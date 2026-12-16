import { ArtCarousel } from "@/components/home/ArtCarousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EXPLORE_ART_HEADING, GALLERY_ARTWORKS } from "@/lib/home-data";

/**
 * Gallery showcase band wrapping the interactive Embla artwork carousel.
 */
export function ExploreArtSection() {
  return (
    <section className="bg-paper py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        <SectionHeading
          title={EXPLORE_ART_HEADING.title}
          subtitle={EXPLORE_ART_HEADING.subtitle}
        />
        <ArtCarousel artworks={GALLERY_ARTWORKS} />
      </div>
    </section>
  );
}

