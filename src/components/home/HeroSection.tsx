import Image from "next/image";
import { LinkButton } from "@/components/ui/Button";
import { HERO_CONTENT } from "@/lib/home-data";

/**
 * Full-bleed hero banner with high-contrast scrim, primary CTA, and desktop social links.
 */
export function HeroSection() {
  return (
    <section className="relative flex min-h-[75vh] items-center overflow-hidden bg-ink text-white sm:min-h-[82vh]">
      <Image
        src={HERO_CONTENT.imageSrc}
        alt={HERO_CONTENT.imageAlt}
        fill
        sizes="100vw"
        preload
        fetchPriority="high"
        className="object-cover object-center"
      />

      {/* Multi-layered scrim keeps foreground text legible over any artwork */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/55 bg-gradient-to-r from-black/85 via-black/65 to-black/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/30"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 font-heading text-xs font-medium uppercase tracking-[0.2em] text-brand-on-dark sm:text-sm">
            <span aria-hidden="true" className="inline-block h-2 w-2 rotate-45 bg-brand" />
            {HERO_CONTENT.eyebrow}
          </p>

          <h1 className="mt-3 font-heading text-4xl font-bold uppercase tracking-wide text-white drop-shadow-sm sm:text-6xl">
            {HERO_CONTENT.heading}
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">
            {HERO_CONTENT.tagline}
          </p>

          <div className="mt-8">
            <LinkButton
              href={HERO_CONTENT.ctaHref}
              size="lg"
              className="hover:border-white hover:bg-white hover:text-ink"
            >
              {HERO_CONTENT.ctaLabel}
            </LinkButton>
          </div>
        </div>

        <aside
          aria-label="Studio social links"
          className="hidden md:flex md:flex-col md:items-end md:gap-4"
        >
          <span className="h-10 w-px bg-white/30" aria-hidden="true" />
          {HERO_CONTENT.socialLinks.map((social) => (
            <a
              key={social.label}
              href={social.href}
              className="font-heading text-xs uppercase tracking-widest text-white/80 transition-colors hover:text-brand motion-reduce:transition-none"
            >
              {social.label}
            </a>
          ))}
          <span className="h-10 w-px bg-white/30" aria-hidden="true" />
        </aside>
      </div>
    </section>
  );
}

