import type { Metadata } from "next";
import Image from "next/image";
import { ArtCarousel } from "@/components/home/ArtCarousel";
import { PageBanner } from "@/components/layout/PageBanner";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ABOUT_PAGE_CONTENT } from "@/lib/pages-data";

export const metadata: Metadata = {
  title: "About | Crimson Canvas",
  description:
    "Learn about the Crimson Canvas painting studio, materials, and archived collector works.",
};

export default function AboutPage() {
  return (
    <>
      <PageBanner
        title="About Us"
        subtitle="The studio craft, materials, and visual discipline behind Crimson Canvas."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pages" },
          { label: "About" },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12">
          <div className="min-w-0">
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-sm bg-paper">
              <Image
                src={ABOUT_PAGE_CONTENT.imageSrc}
                alt={ABOUT_PAGE_CONTENT.imageAlt}
                fill
                sizes="(max-width: 1023px) 100vw, 560px"
                className="object-cover transition-transform duration-300 hover:scale-[1.02] motion-reduce:transition-none motion-reduce:hover:scale-100"
              />
              <span className="absolute top-4 left-4 bg-brand px-3 py-1 font-heading text-xs font-medium uppercase tracking-widest text-white shadow-sm">
                {ABOUT_PAGE_CONTENT.highlightLabel}
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-6">
            <SectionHeading title={ABOUT_PAGE_CONTENT.heading} />

            <div className="space-y-4 text-sm leading-relaxed text-ink/80 sm:text-base">
              {ABOUT_PAGE_CONTENT.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className="flex items-center gap-4 border border-ink/10 bg-paper p-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-white">
                <Image
                  src={ABOUT_PAGE_CONTENT.secondaryImageSrc}
                  alt={ABOUT_PAGE_CONTENT.secondaryImageAlt}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <p className="text-xs leading-relaxed text-ink/75 sm:text-sm">
                Every portrait and study is finished with thick impasto texture
                and deep crimson accents.
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-4 border-y border-ink/10 py-5 sm:grid-cols-3">
              {ABOUT_PAGE_CONTENT.stats.map((stat) => (
                <div key={stat.id}>
                  <dt className="text-xs uppercase tracking-wider text-ink/65">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 font-heading text-2xl font-bold text-brand sm:text-3xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div>
              <LinkButton href={ABOUT_PAGE_CONTENT.ctaHref}>
                {ABOUT_PAGE_CONTENT.ctaLabel}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-paper py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <SectionHeading
            title={ABOUT_PAGE_CONTENT.recentlySoldTitle}
            subtitle={ABOUT_PAGE_CONTENT.recentlySoldSubtitle}
          />
          <ArtCarousel
            artworks={ABOUT_PAGE_CONTENT.recentlySoldArtworks}
            ariaLabel="Recently sold paintings carousel"
          />
        </div>
      </section>
    </>
  );
}
