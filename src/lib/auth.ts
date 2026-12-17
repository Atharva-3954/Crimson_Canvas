import "server-only";
import { redirect } from "next/navigation";
import { sanitizeRedirectPath } from "@/lib/auth-validation";
import { createClient } from "@/lib/supabase/server";
import type { AuthUserSummary } from "@/types/auth";
import type { ProfileRow } from "@/types/database";

type ProfileSummaryRow = Pick<ProfileRow, "id" | "email" | "full_name" | "role">;

/**
 * Verifies the user with the Supabase Auth server and loads their profile.
 * Returns null if the session is invalid or the profile cannot be loaded.
 */
export async function getVerifiedUser(): Promise<AuthUserSummary | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      if (profileError) {
        console.error("Profile lookup failed:", {
          code: profileError.code,
          message: profileError.message,
        });
      }
      return null;
    }

    const typedProfile = profile as ProfileSummaryRow;
    return {
      id: typedProfile.id,
      email: typedProfile.email ?? user.email ?? "",
      fullName: typedProfile.full_name,
      role: typedProfile.role,
    };
  } catch {
    return null;
  }
}

/**
 * Requires an authenticated user with a valid profile, redirecting to /login otherwise.
 */
export async function requireAuth(nextPath: string): Promise<AuthUserSummary> {
  const user = await getVerifiedUser();
  if (!user) {
    const safeNext = sanitizeRedirectPath(nextPath, "/account");
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }
  return user;
}

/**
 * Requires a verified user; returns null when authenticated user lacks the admin role.
 */
export async function requireAdminOrNull(): Promise<AuthUserSummary | null> {
  const user = await requireAuth("/admin");
  if (user.role !== "admin") {
    return null;
  }
  return user;
}
