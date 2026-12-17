import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { requireAuth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Checkout | Crimson Canvas",
  description: "Protected demo checkout page for Crimson Canvas.",
};

async function CheckoutContent() {
  const user = await requireAuth("/checkout");

  return (
    <div className="border border-ink/10 bg-paper p-6 sm:p-10">
      <SectionHeading
        title="Checkout Coming Soon"
        subtitle={`Signed in as ${user.fullName ?? user.email}`}
      />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-base">
        This protected checkout route will hold the validated shipping address
        form and Razorpay test-mode payment flow in the next step. No real
        payments are processed in this portfolio project.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/cart" className={getButtonClasses({ variant: "solid" })}>
          Back to Cart
        </Link>
        <Link
          href="/shop"
          className={getButtonClasses({ variant: "outline" })}
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <>
      <PageBanner
        title="Checkout"
        subtitle="Portfolio demo checkout — protected route for signed-in customers."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: "Checkout" },
        ]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <CheckoutContent />
          </Suspense>
        </div>
      </section>
    </>
  );
}
