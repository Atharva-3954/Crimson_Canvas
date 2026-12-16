import type { Metadata } from "next";
import Image from "next/image";
import { Star } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { REVIEWS_LIST } from "@/lib/pages-data";

export const metadata: Metadata = {
  title: "Reviews | Crimson Canvas",
};

const STAR_SLOTS = [1, 2, 3, 4, 5] as const;

export default function ReviewsPage() {
  return (
    <>
      <PageBanner
        title="Client Reviews"
        subtitle="Sample collector feedback shown for portfolio demonstration."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pages" },
          { label: "Reviews" },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <SectionHeading
            title="Collector Feedback"
            subtitle="All names, avatars, and ratings below are sample placeholder data."
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {REVIEWS_LIST.map((review) => (
              <article
                key={review.id}
                className="flex min-w-0 flex-col justify-between border border-ink/10 bg-paper p-6 transition-colors duration-200 hover:border-brand motion-reduce:transition-none sm:p-8"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="img"
                      aria-label={`Rated ${review.rating} out of 5 stars`}
                      className="flex items-center gap-1"
                    >
                      {STAR_SLOTS.map((slot) => (
                        <Star
                          key={slot}
                          aria-hidden="true"
                          className={`h-4 w-4 ${
                            slot <= review.rating
                              ? "fill-brand text-brand"
                              : "text-ink/25"
                          }`}
                        />
                      ))}
                    </div>

                    <span className="border border-brand/30 bg-white px-2.5 py-0.5 font-heading text-[11px] font-medium uppercase tracking-widest text-brand">
                      Sample Data
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-ink/85 sm:text-base">
                    &ldquo;{review.text}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3.5 border-t border-ink/10 pt-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-ink/15 bg-white">
                    <Image
                      src={review.imageSrc}
                      alt={review.imageAlt}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-heading text-base font-bold uppercase tracking-wide text-ink">
                      {review.name}
                    </h2>
                    <p className="text-xs text-ink/65">{review.role}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
