import { Layers, Palette } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { ART_OF_PAINTING_CONTENT } from "@/lib/home-data";
import type { PillarIconKey } from "@/types/home";

function PillarIcon({ icon }: { icon: PillarIconKey }) {
  if (icon === "palette") {
    return <Palette className="h-7 w-7" aria-hidden="true" />;
  }
  return <Layers className="h-7 w-7" aria-hidden="true" />;
}

/**
 * Dark editorial band pairing intro copy with two white cards that turn red on hover.
 */
export function ArtOfPaintingSection() {
  return (
    <section className="bg-ink py-16 text-white sm:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="flex items-stretch gap-3">
            <span aria-hidden="true" className="w-1.5 shrink-0 bg-brand" />
            <h2 className="font-heading text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">
              {ART_OF_PAINTING_CONTENT.heading}
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-white/80 sm:text-base">
            {ART_OF_PAINTING_CONTENT.description}
          </p>

          <div className="pt-1">
            <LinkButton
              href={ART_OF_PAINTING_CONTENT.ctaHref}
              className="hover:border-white hover:bg-white hover:text-ink"
            >
              {ART_OF_PAINTING_CONTENT.ctaLabel}
            </LinkButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
          {ART_OF_PAINTING_CONTENT.cards.map((card) => (
            <article
              key={card.id}
              className="group border border-white/10 bg-white p-6 text-ink transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white motion-reduce:transition-none sm:p-7"
            >
              <div className="text-brand transition-colors duration-200 group-hover:text-white motion-reduce:transition-none">
                <PillarIcon icon={card.icon} />
              </div>

              <h3 className="mt-5 font-heading text-xl font-bold uppercase tracking-wide">
                {card.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-ink/75 transition-colors duration-200 group-hover:text-white/90 motion-reduce:transition-none">
                {card.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

