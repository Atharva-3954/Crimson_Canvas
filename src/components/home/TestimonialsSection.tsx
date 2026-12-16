import { Quote } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  SAMPLE_TESTIMONIALS,
  TESTIMONIALS_HEADING,
} from "@/lib/home-data";

/**
 * Sample collector testimonials grid (1 column on mobile, 2 columns on desktop).
 */
export function TestimonialsSection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        <SectionHeading
          title={TESTIMONIALS_HEADING.title}
          subtitle={TESTIMONIALS_HEADING.subtitle}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <figure
              key={item.id}
              className="flex flex-col justify-between border border-ink/10 bg-paper p-6 transition-colors duration-200 hover:border-brand motion-reduce:transition-none sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <Quote className="h-6 w-6 text-brand" aria-hidden="true" />
                  <span className="border border-brand/30 bg-white px-2.5 py-0.5 font-heading text-[11px] font-medium uppercase tracking-widest text-brand">
                    {item.sampleLabel}
                  </span>
                </div>

                <blockquote className="mt-4 text-sm leading-relaxed text-ink/85 sm:text-base">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <figcaption className="mt-6 border-t border-ink/10 pt-4">
                <p className="font-heading text-base font-bold uppercase tracking-wide text-ink">
                  {item.author}
                </p>
                <p className="text-xs text-ink/65">{item.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

