import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Cart | Crimson Canvas",
};

export default function CartPage() {
  return (
    <PlaceholderPage
      title="Your Cart"
      subtitle="Review selected paintings before demo checkout."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Shop", href: "/shop" },
        { label: "Cart" },
      ]}
      description="This placeholder page will display cart items, quantities, and totals powered by Zustand in an upcoming step."
    />
  );
}

