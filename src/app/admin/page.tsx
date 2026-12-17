import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin | Crimson Canvas",
  description: "Admin-only dashboard placeholder for Crimson Canvas.",
};

async function AdminContent() {
  const admin = await requireAdminOrNull();

  if (!admin) {
    return (
      <div
        role="alert"
        className="border-l-4 border-brand bg-paper p-6 sm:p-10"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            aria-hidden="true"
            className="mt-0.5 h-6 w-6 shrink-0 text-brand"
          />
          <div>
            <h2 className="font-heading text-2xl font-bold uppercase tracking-wide text-ink">
              Admin Access Required
            </h2>
            <p className="mt-2 max-w-xl text-sm text-ink/80 sm:text-base">
              Your account does not have administrator permissions to view this
              page.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/account"
                className={getButtonClasses({ variant: "solid" })}
              >
                Go to My Account
              </Link>
              <Link
                href="/"
                className={getButtonClasses({ variant: "outline" })}
              >
                Return Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-ink/10 bg-paper p-6 sm:p-10">
      <div className="mb-4 inline-flex items-center gap-2 bg-white px-3 py-1 font-heading text-xs font-semibold uppercase tracking-widest text-brand">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        <span>Verified Admin · {admin.email}</span>
      </div>
      <SectionHeading title="Admin Dashboard Placeholder" />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-base">
        This admin-only area is protected on both the proxy edge and inside the
        server page check. Product, order, coupon, and message management tools
        will be built here in a later step.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/shop" className={getButtonClasses({ variant: "solid" })}>
          View Storefront
        </Link>
        <Link
          href="/account"
          className={getButtonClasses({ variant: "outline" })}
        >
          My Account
        </Link>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <PageBanner
        title="Admin Dashboard"
        subtitle="Restricted studio administration area."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Admin" }]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <AdminContent />
          </Suspense>
        </div>
      </section>
    </>
  );
}
