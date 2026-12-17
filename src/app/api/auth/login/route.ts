import { NextResponse } from "next/server";
import { loginSchema, sanitizeRedirectPath } from "@/lib/auth-validation";
import { createClient } from "@/lib/supabase/server";
import type { AuthActionResponse } from "@/types/auth";
import type { ProfileRow } from "@/types/database";

type ProfileSummaryRow = Pick<ProfileRow, "id" | "email" | "full_name" | "role">;

function mapLoginError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email before signing in.";
  }
  return "Unable to sign in right now. Please try again.";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<AuthActionResponse>(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    return NextResponse.json<AuthActionResponse>(
      {
        ok: false,
        error: "Please check your email and password.",
        fieldErrors: {
          email: flattened.email?.[0],
          password: flattened.password?.[0],
        },
      },
      { status: 400 }
    );
  }

  const { email, password, next } = parsed.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json<AuthActionResponse>(
        {
          ok: false,
          error: error
            ? mapLoginError(error.message)
            : "Incorrect email or password.",
        },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      return NextResponse.json<AuthActionResponse>(
        {
          ok: false,
          error: "Unable to load your account profile. Please try again.",
        },
        { status: 403 }
      );
    }

    const typedProfile = profile as ProfileSummaryRow;
    const redirectTo = sanitizeRedirectPath(next, "/account");

    return NextResponse.json<AuthActionResponse>({
      ok: true,
      redirectTo,
      user: {
        id: typedProfile.id,
        email: typedProfile.email ?? data.user.email ?? email,
        fullName: typedProfile.full_name,
        role: typedProfile.role,
      },
    });
  } catch {
    return NextResponse.json<AuthActionResponse>(
      { ok: false, error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
