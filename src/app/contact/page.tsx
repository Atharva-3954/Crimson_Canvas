import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Contact | Crimson Canvas",
};

export default function ContactPage() {
  return (
    <PlaceholderPage
      title="Contact Us"
      subtitle="Inquire about commissions, gallery visits, or portfolio details."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      description="This placeholder page will include a validated inquiry form powered by React Hook Form, Zod, and Resend in an upcoming step."
    />
  );
}

