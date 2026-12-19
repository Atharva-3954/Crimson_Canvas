"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GalleryArtwork } from "@/types/home";

interface ArtCarouselProps {
  artworks: readonly GalleryArtwork[];
  ariaLabel?: string;
}

/**
 * Interactive Embla artwork carousel supporting swipe, buttons, and keyboard arrows.
 */
export function ArtCarousel({
  artworks,
  ariaLabel = "Explore our art carousel",
}: ArtCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: true,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) {
      return;
    }
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollNext();
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-xs font-medium uppercase tracking-widest text-ink/65">
          Piece {selectedIndex + 1} of {artworks.length}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={scrollPrev}
            aria-label="Previous artwork"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-ink/20 bg-white text-ink transition-colors hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={scrollNext}
            aria-label="Next artwork"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-ink/20 bg-white text-ink transition-colors hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={emblaRef} className="overflow-hidden">
        <div className="-ml-4 flex touch-pan-y">
          {artworks.map((artwork) => (
            <article
              key={artwork.id}
              className="min-w-0 flex-[0_0_85%] pl-4 sm:flex-[0_0_48%] lg:flex-[0_0_32%]"
            >
              <div className="group border border-ink/10 bg-white transition-colors duration-200 hover:border-brand motion-reduce:transition-none">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-ink/5">
                  <Image
                    src={artwork.imageSrc}
                    alt={artwork.imageAlt}
                    fill
                    sizes="(max-width: 639px) 85vw, (max-width: 1023px) 48vw, 380px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
                    {artwork.title}
                  </h3>
                  <p className="mt-1 text-xs uppercase tracking-wider text-ink/65">
                    {artwork.medium} · {artwork.dimensions}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

