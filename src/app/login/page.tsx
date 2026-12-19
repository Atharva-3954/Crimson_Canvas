import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { PageBanner } from "@/components/layout/PageBanner";
import { getVerifiedUser } from "@/lib/auth";
import { sanitizeRedirectPath } from "@/lib/auth-validation";
import type { RawSearchParams } from "@/types/shop";

export const metadata: Metadata = {
  title: "Log In | Crimson Canvas",
  description: "Sign in to your Crimson Canvas account to view orders and checkout.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<RawSearchParams>;
}

async function LoginGate({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const safeNext = sanitizeRedirectPath(rawNext, "/account");

  const user = await getVerifiedUser();
  if (user) {
    redirect(safeNext);
  }

  return <AuthForm mode="login" nextPath={safeNext} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <>
      <PageBanner
        title="Log In"
        subtitle="Sign in with your email and password to access your account."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Log In" }]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="mx-auto h-80 max-w-md border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <LoginGate searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
