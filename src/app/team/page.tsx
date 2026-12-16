import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Team | Crimson Canvas",
};

export default function TeamPage() {
  return (
    <PlaceholderPage
      title="Our Team"
      subtitle="Meet the resident artists and curators at Crimson Canvas."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Pages" },
        { label: "Team" },
      ]}
      description="This placeholder page will introduce the studio artists, framers, and curators in an upcoming step."
    />
  );
}

