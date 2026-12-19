import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { CartView } from "@/components/shop/CartView";

export const metadata: Metadata = {
  title: "Cart | Crimson Canvas",
  description:
    "Review your selected paintings, update quantities, apply a coupon, and view server-calculated INR totals.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <>
      <PageBanner
        title="Your Cart"
        subtitle="Review selected paintings, apply a coupon code, and check totals before checkout."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: "Cart" },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <CartView />
        </div>
      </section>
    </>
  );
}
