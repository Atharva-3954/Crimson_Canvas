import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export const metadata: Metadata = {
  title: "Shop | Crimson Canvas",
};

export default function ShopPage() {
  return (
    <PlaceholderPage
      title="Shop Paintings"
      subtitle="Browse original canvases and gallery editions (portfolio demo)."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      description="This placeholder page will host the filterable painting catalog with artwork cards and detail views in an upcoming step."
    />
  );
}

