import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Reviews | Crimson Canvas",
};

export default function ReviewsPage() {
  return (
    <PlaceholderPage
      title="Client Reviews"
      subtitle="Feedback from collectors and interior collaborators."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Pages" },
        { label: "Reviews" },
      ]}
      description="This placeholder page will feature collector testimonials and gallery exhibition notes in an upcoming step."
    />
  );
}

