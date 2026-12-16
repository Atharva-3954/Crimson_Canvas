import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Services | Crimson Canvas",
};

export default function ServicesPage() {
  return (
    <PlaceholderPage
      title="Services"
      subtitle="Custom commissions, framing, and art consultation."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Services" }]}
      description="This placeholder page will outline custom canvas commissions, archival framing, and space curation services in an upcoming step."
    />
  );
}

