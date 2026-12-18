"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { AuthActionResponse } from "@/types/auth";

const AUTH_REQUEST_TIMEOUT_MS = 15_000;
const AUTH_NAV_FALLBACK_MS = 8_000;

interface AuthFormProps {
  mode: "login" | "signup";
  nextPath: string;
}

const inputClasses =
  "mt-1.5 block w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:opacity-60";

/**
 * Email/password authentication form supporting login and signup with server-side Zod validation.
 */
export function AuthForm({ mode, nextPath }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"fullName" | "email" | "password", string>>
  >({});

  const abortRef = useRef<AbortController | null>(null);
  const fetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (fetchTimerRef.current) {
      clearTimeout(fetchTimerRef.current);
      fetchTimerRef.current = null;
    }
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    abortRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearTimers();
      setIsSubmitting(false);
    };
  }, [clearTimers]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    clearTimers();

    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;

    fetchTimerRef.current = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, AUTH_REQUEST_TIMEOUT_MS);

    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
      const payload = isSignup
        ? { fullName, email, password, next: nextPath }
        : { email, password, next: nextPath };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = (await response.json()) as AuthActionResponse;

      if (fetchTimerRef.current) {
        clearTimeout(fetchTimerRef.current);
        fetchTimerRef.current = null;
      }
      abortRef.current = null;

      if (!response.ok || !data.ok) {
        setFormError(data.error ?? "Authentication failed. Please try again.");
        setFieldErrors(data.fieldErrors ?? {});
        setIsSubmitting(false);
        return;
      }

      if (data.user) {
        window.dispatchEvent(
          new CustomEvent("crimson-auth-changed", { detail: data.user })
        );
      }

      navTimerRef.current = setTimeout(() => {
        navTimerRef.current = null;
        setIsSubmitting(false);
        setFormError("Taking longer than usual. Please try again.");
      }, AUTH_NAV_FALLBACK_MS);

      router.replace(data.redirectTo ?? "/account");
    } catch (err) {
      if (fetchTimerRef.current) {
        clearTimeout(fetchTimerRef.current);
        fetchTimerRef.current = null;
      }
      abortRef.current = null;

      if (
        timedOut ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        setFormError(
          "Sign-in timed out. Please check your connection and try again."
        );
      } else {
        setFormError("Network error. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto max-w-md space-y-5 border border-ink/10 bg-paper p-6 sm:p-8"
    >
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-l-4 border-brand bg-white p-3.5 text-sm text-ink"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p>{formError}</p>
        </div>
      ) : null}

      {isSignup ? (
        <div>
          <label
            htmlFor="auth-fullname"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Full Name
          </label>
          <input
            id="auth-fullname"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            disabled={isSubmitting}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your full name"
            className={inputClasses}
          />
          {fieldErrors.fullName ? (
            <p className="mt-1 text-xs text-brand">{fieldErrors.fullName}</p>
          ) : null}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="auth-email"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Email Address
        </label>
        <input
          id="auth-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isSubmitting}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className={inputClasses}
        />
        {fieldErrors.email ? (
          <p className="mt-1 text-xs text-brand">{fieldErrors.email}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="auth-password"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Password
        </label>
        <input
          id="auth-password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          disabled={isSubmitting}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={isSignup ? "At least 8 characters" : "Enter password"}
          className={inputClasses}
        />
        {fieldErrors.password ? (
          <p className="mt-1 text-xs text-brand">{fieldErrors.password}</p>
        ) : null}
      </div>

      <Button type="submit" fullWidth disabled={isSubmitting}>
        {isSubmitting
          ? isSignup
            ? "Creating Account..."
            : "Signing In..."
          : isSignup
            ? "Create Account"
            : "Log In"}
      </Button>

      <p className="border-t border-ink/10 pt-4 text-center text-sm text-ink/75">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link
              href={
                nextPath !== "/account"
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : "/login"
              }
              className="font-semibold text-brand hover:underline"
            >
              Log in
            </Link>
          </>
        ) : (
          <>
            New to Crimson Canvas?{" "}
            <Link
              href={
                nextPath !== "/account"
                  ? `/signup?next=${encodeURIComponent(nextPath)}`
                  : "/signup"
              }
              className="font-semibold text-brand hover:underline"
            >
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
