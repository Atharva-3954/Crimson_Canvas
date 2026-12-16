import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Projects | Crimson Canvas",
};

export default function ProjectsPage() {
  return (
    <PlaceholderPage
      title="Projects"
      subtitle="Selected commission series, murals, and themed gallery exhibitions."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Pages" },
        { label: "Projects" },
      ]}
      description="This placeholder page will showcase curated series and past studio commissions in an upcoming step."
    />
  );
}

