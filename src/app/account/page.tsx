import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { requireAuth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "My Account | Crimson Canvas",
  description: "Manage your Crimson Canvas account and view your orders.",
  robots: { index: false, follow: false },
};

async function AccountContent() {
  const user = await requireAuth("/account");

  return (
    <div className="space-y-8">
      <div className="border border-ink/10 bg-paper p-6 sm:p-8">
        <SectionHeading title="Profile Details" />
        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <dt className="font-heading text-xs uppercase tracking-wider text-ink/60">
              Full Name
            </dt>
            <dd className="mt-1 text-base font-semibold text-ink">
              {user.fullName || "Customer"}
            </dd>
          </div>
          <div>
            <dt className="font-heading text-xs uppercase tracking-wider text-ink/60">
              Email Address
            </dt>
            <dd className="mt-1 break-all text-base font-medium text-ink">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="font-heading text-xs uppercase tracking-wider text-ink/60">
              Role
            </dt>
            <dd className="mt-1 inline-block bg-white px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-widest text-brand">
              {user.role}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/account/orders"
          className={getButtonClasses({ variant: "solid" })}
        >
          View My Orders
        </Link>
        <Link
          href="/shop"
          className={getButtonClasses({ variant: "outline" })}
        >
          Browse Shop
        </Link>
        <Link
          href="/cart"
          className={getButtonClasses({ variant: "outline" })}
        >
          Open Cart
        </Link>
        {user.role === "admin" ? (
          <Link
            href="/admin"
            className={getButtonClasses({ variant: "outline" })}
          >
            Admin Dashboard
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <>
      <PageBanner
        title="My Account"
        subtitle="Your signed-in Crimson Canvas profile and quick links."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "My Account" }]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <AccountContent />
          </Suspense>
        </div>
      </section>
    </>
  );
}
