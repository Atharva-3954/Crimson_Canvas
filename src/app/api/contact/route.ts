import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  type ContactApiResponse,
  type ContactFieldName,
  contactFormSchema,
} from "@/lib/contact-validation";
import { createAdminClient } from "@/lib/supabase/admin";

const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_MESSAGES_PER_HOUR = 3;
const MAX_TRACKED_IP_BUCKETS = 2000;
const PLAUSIBLE_IP_REGEX = /^[0-9a-fA-F:.]{3,45}$/;

// Bounded in-memory IP window store (complemented by DB-level per-email checks).
const recentIpTimestamps = new Map<string, number[]>();

function getUntrustedIpKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim() ?? "";
  const token = PLAUSIBLE_IP_REGEX.test(candidate)
    ? candidate.toLowerCase()
    : "unattributed";

  return crypto.createHash("sha256").update(token).digest("hex");
}

function getRecentIpCount(ipKey: string, nowMs: number): number {
  const cutoff = nowMs - ONE_HOUR_MS;
  const timestamps = (recentIpTimestamps.get(ipKey) ?? []).filter(
    (ts) => ts > cutoff
  );

  if (timestamps.length === 0) {
    recentIpTimestamps.delete(ipKey);
  } else {
    recentIpTimestamps.set(ipKey, timestamps);
  }

  return timestamps.length;
}

function recordIpAttempt(ipKey: string, nowMs: number): void {
  const cutoff = nowMs - ONE_HOUR_MS;
  const existing = (recentIpTimestamps.get(ipKey) ?? []).filter(
    (ts) => ts > cutoff
  );

  if (
    !recentIpTimestamps.has(ipKey) &&
    recentIpTimestamps.size >= MAX_TRACKED_IP_BUCKETS
  ) {
    const oldestKey = recentIpTimestamps.keys().next().value;
    if (oldestKey) {
      recentIpTimestamps.delete(oldestKey);
    }
  }

  recentIpTimestamps.set(ipKey, [...existing, nowMs]);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ContactApiResponse>(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json<ContactApiResponse>(
      { ok: false, error: "Invalid inquiry details." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;

  // Hidden honeypot check: silently succeed without storing bot submissions.
  if (typeof record.company === "string" && record.company.trim().length > 0) {
    return NextResponse.json<ContactApiResponse>({
      ok: true,
      message:
        "Thank you for your message! Our studio will review your inquiry soon.",
    });
  }

  const parsed = contactFormSchema.safeParse({
    name: typeof record.name === "string" ? record.name : "",
    email: typeof record.email === "string" ? record.email : "",
    subject: typeof record.subject === "string" ? record.subject : "",
    phone: typeof record.phone === "string" ? record.phone : "",
    message: typeof record.message === "string" ? record.message : "",
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<ContactFieldName, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key as ContactFieldName]) {
        fieldErrors[key as ContactFieldName] = issue.message;
      }
    }

    return NextResponse.json<ContactApiResponse>(
      {
        ok: false,
        error: "Please fix the highlighted fields before sending.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const nowMs = Date.now();
  const oneHourAgoIso = new Date(nowMs - ONE_HOUR_MS).toISOString();
  const ipKey = getUntrustedIpKey(request);

  if (getRecentIpCount(ipKey, nowMs) >= MAX_MESSAGES_PER_HOUR) {
    return NextResponse.json<ContactApiResponse>(
      {
        ok: false,
        error:
          "Too many inquiries have been sent from this connection recently. Please wait an hour and try again.",
      },
      { status: 429 }
    );
  }

  try {
    const admin = createAdminClient();

    const { count: recentEmailCount, error: countError } = await admin
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("email", parsed.data.email)
      .gte("created_at", oneHourAgoIso);

    if (countError) {
      console.error("[contact] Rate limit lookup failed:", {
        code: countError.code,
      });
      return NextResponse.json<ContactApiResponse>(
        {
          ok: false,
          error: "Unable to send your message right now. Please try again.",
        },
        { status: 500 }
      );
    }

    if ((recentEmailCount ?? 0) >= MAX_MESSAGES_PER_HOUR) {
      return NextResponse.json<ContactApiResponse>(
        {
          ok: false,
          error:
            "You have sent the maximum number of messages for this hour. Please try again later.",
        },
        { status: 429 }
      );
    }

    const { error: insertError } = await admin.from("messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      phone: parsed.data.phone || null,
      message: parsed.data.message,
      status: "new",
    });

    if (insertError) {
      console.error("[contact] Insert failed:", {
        code: insertError.code,
      });
      return NextResponse.json<ContactApiResponse>(
        {
          ok: false,
          error: "Unable to send your message right now. Please try again.",
        },
        { status: 500 }
      );
    }

    recordIpAttempt(ipKey, nowMs);
    revalidatePath("/admin");
    revalidatePath("/admin/messages");

    return NextResponse.json<ContactApiResponse>(
      {
        ok: true,
        message:
          "Thank you for reaching out! Your inquiry has been received and our studio will reply soon.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json<ContactApiResponse>(
      {
        ok: false,
        error: "Unable to send your message right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
