import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { PageBanner } from "@/components/layout/PageBanner";
import { requireAuth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Checkout | Crimson Canvas",
  description: "Review your shipping details and proceed to test payment.",
  robots: { index: false, follow: false },
};

async function CheckoutContent() {
  const user = await requireAuth("/checkout");

  return (
    <CheckoutView
      userFullName={user.fullName ?? ""}
      userEmail={user.email}
    />
  );
}

export default function CheckoutPage() {
  return (
    <>
      <PageBanner
        title="Checkout"
        subtitle="Review your shipping details and proceed to test payment."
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
              <div className="h-80 border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <CheckoutContent />
          </Suspense>
        </div>
      </section>
    </>
  );
}
