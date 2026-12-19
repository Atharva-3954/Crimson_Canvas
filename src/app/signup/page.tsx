import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { PageBanner } from "@/components/layout/PageBanner";
import { getVerifiedUser } from "@/lib/auth";
import { sanitizeRedirectPath } from "@/lib/auth-validation";
import type { RawSearchParams } from "@/types/shop";

export const metadata: Metadata = {
  title: "Sign Up | Crimson Canvas",
  description: "Create a Crimson Canvas customer account.",
  robots: { index: false, follow: false },
};

interface SignupPageProps {
  searchParams: Promise<RawSearchParams>;
}

async function SignupGate({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const safeNext = sanitizeRedirectPath(rawNext, "/account");

  const user = await getVerifiedUser();
  if (user) {
    redirect(safeNext);
  }

  return <AuthForm mode="signup" nextPath={safeNext} />;
}

export default function SignupPage({ searchParams }: SignupPageProps) {
  return (
    <>
      <PageBanner
        title="Sign Up"
        subtitle="Create a customer account to track your orders."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Sign Up" }]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="mx-auto h-96 max-w-md border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <SignupGate searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
