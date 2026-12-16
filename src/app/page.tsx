import { AboutSection } from "@/components/home/AboutSection";
import { ArtOfPaintingSection } from "@/components/home/ArtOfPaintingSection";
import { ExploreArtSection } from "@/components/home/ExploreArtSection";
import { HeroSection } from "@/components/home/HeroSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";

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
