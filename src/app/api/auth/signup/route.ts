import { NextResponse } from "next/server";
import { sanitizeRedirectPath, signupSchema } from "@/lib/auth-validation";
import { createClient } from "@/lib/supabase/server";
import type { AuthActionResponse } from "@/types/auth";
import type { ProfileRow } from "@/types/database";

type ProfileSummaryRow = Pick<ProfileRow, "id" | "email" | "full_name" | "role">;

function mapSignupError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "An account with this email already exists.";
  }
  if (lower.includes("password")) {
    return "Password must be at least 8 characters.";
  }
  return "Unable to create your account right now. Please try again.";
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

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    return NextResponse.json<AuthActionResponse>(
      {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors: {
          fullName: flattened.fullName?.[0],
          email: flattened.email?.[0],
          password: flattened.password?.[0],
        },
      },
      { status: 400 }
    );
  }

  const { fullName, email, password, next } = parsed.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error || !data.user) {
      return NextResponse.json<AuthActionResponse>(
        {
          ok: false,
          error: error
            ? mapSignupError(error.message)
            : "Unable to create your account right now.",
        },
        { status: 400 }
      );
    }

    if (!data.session) {
      return NextResponse.json<AuthActionResponse>(
        {
          ok: false,
          error:
            "Account created, but email confirmation is enabled in Supabase. Please disable email confirmation or confirm your email to sign in.",
        },
        { status: 400 }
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
          error: "Account created, but profile could not be loaded.",
        },
        { status: 500 }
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
      {
        ok: false,
        error: "Unable to create your account right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
