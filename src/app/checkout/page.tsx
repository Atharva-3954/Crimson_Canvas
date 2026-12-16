import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Checkout | Crimson Canvas",
};

export default function CheckoutPage() {
  return (
    <PlaceholderPage
      title="Checkout"
      subtitle="Portfolio demo checkout — no real purchases or payments."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Shop", href: "/shop" },
        { label: "Checkout" },
      ]}
      description="This placeholder page will hold the validated shipping form and Razorpay test-mode integration in an upcoming step."
    />
  );
}

