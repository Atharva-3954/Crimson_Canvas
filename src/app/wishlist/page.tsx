import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { WishlistView } from "@/components/shop/WishlistView";

export const metadata: Metadata = {
  title: "Wishlist | Crimson Canvas",
  description: "View your saved favourite paintings and move them to your cart.",
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <>
      <PageBanner
        title="Your Wishlist"
        subtitle="Saved paintings ready to move into your cart whenever you decide."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: "Wishlist" },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <WishlistView />
        </div>
      </section>
    </>
  );
}
