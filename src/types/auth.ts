import type { UserRole } from "@/types/database";

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
}

export interface AuthActionResponse {
  ok: boolean;
  redirectTo?: string;
  user?: AuthUserSummary;
  error?: string;
  fieldErrors?: Partial<Record<"fullName" | "email" | "password", string>>;
}
