import type { Metadata } from "next";
import { AboutSection } from "@/components/home/AboutSection";
import { ArtOfPaintingSection } from "@/components/home/ArtOfPaintingSection";
import { ExploreArtSection } from "@/components/home/ExploreArtSection";
import { HeroSection } from "@/components/home/HeroSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";

export const metadata: Metadata = {
  title: "Crimson Canvas | Contemporary Painting Gallery & Art Shop",
  description:
    "Explore bold contemporary canvas paintings, curated studio collections, bespoke services, and original works at Crimson Canvas.",
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <ArtOfPaintingSection />
      <AboutSection />
      <ExploreArtSection />
      <TestimonialsSection />
    </>
  );
}
