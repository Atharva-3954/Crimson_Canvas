import Image from "next/image";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ABOUT_CONTENT } from "@/lib/home-data";

/**
 * Studio introduction section with painting on the left and copy, highlight box, and CTA on the right.
 */
export function AboutSection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12">
        <div className="relative aspect-[6/7] w-full overflow-hidden rounded-sm bg-paper">
          <Image
            src={ABOUT_CONTENT.imageSrc}
            alt={ABOUT_CONTENT.imageAlt}
            fill
            sizes="(max-width: 1023px) 100vw, 560px"
            className="object-cover transition-transform duration-300 hover:scale-[1.02] motion-reduce:transition-none motion-reduce:hover:scale-100"
          />
        </div>

        <div className="space-y-6">
          <SectionHeading
            title={ABOUT_CONTENT.heading}
            subtitle={ABOUT_CONTENT.subtitle}
          />

          <p className="text-sm leading-relaxed text-ink/80 sm:text-base">
            {ABOUT_CONTENT.description}
          </p>

          <div className="border-l-4 border-brand bg-paper p-4 sm:p-5">
            <p className="font-heading text-xs font-medium uppercase tracking-widest text-brand">
              {ABOUT_CONTENT.highlightLabel}
            </p>
            <p className="mt-1 font-heading text-xl font-bold uppercase tracking-wide text-ink">
              {ABOUT_CONTENT.highlightValue}
            </p>
            <p className="mt-1 text-sm text-ink/75">
              {ABOUT_CONTENT.highlightNote}
            </p>
          </div>

          <div>
            <LinkButton href={ABOUT_CONTENT.ctaHref}>
              {ABOUT_CONTENT.ctaLabel}
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}

