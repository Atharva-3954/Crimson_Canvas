import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "About | Crimson Canvas",
};

export default function AboutPage() {
  return (
    <PlaceholderPage
      title="About Us"
      subtitle="The story, process, and studio philosophy behind Crimson Canvas."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Pages" },
        { label: "About" },
      ]}
      description="This placeholder page will share the Crimson Canvas studio story, painting techniques, and artistic direction in an upcoming step."
    />
  );
}

