import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StarRating } from "@/components/ui/StarRating";
import { REVIEWS_LIST } from "@/lib/pages-data";
import { getApprovedStudioReviews } from "@/lib/reviews";

export const metadata: Metadata = {
  title: "Reviews | Crimson Canvas",
  description:
    "Read collector and interior designer reflections on Crimson Canvas paintings and framing.",
};

function getReviewerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "CC";
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

async function ApprovedReviewsGrid() {
  const dbReviews = await getApprovedStudioReviews();

  if (dbReviews.length > 0) {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {dbReviews.map((review) => (
          <article
            key={review.id}
            className="flex min-w-0 flex-col justify-between border border-ink/10 bg-paper p-6 transition-colors duration-200 hover:border-brand motion-reduce:transition-none sm:p-8"
          >
            <div>
              <StarRating rating={review.rating} />
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink/85 sm:text-base">
                {review.comment}
              </p>
              {review.productTitle && review.productSlug ? (
                <p className="mt-3 text-xs text-ink/65">
                  Artwork:{" "}
                  <Link
                    href={`/shop/${review.productSlug}`}
                    className="font-medium text-brand hover:underline"
                  >
                    {review.productTitle}
                  </Link>
                </p>
              ) : null}
            </div>

            <div className="mt-6 flex items-center gap-3.5 border-t border-ink/10 pt-4">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white font-heading text-sm font-bold text-brand"
              >
                {getReviewerInitials(review.reviewerName)}
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-base font-bold uppercase tracking-wide text-ink">
                  {review.reviewerName}
                </h2>
                {review.reviewerRole ? (
                  <p className="text-xs text-ink/65">{review.reviewerRole}</p>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {REVIEWS_LIST.map((review) => (
        <article
          key={review.id}
          className="flex min-w-0 flex-col justify-between border border-ink/10 bg-paper p-6 transition-colors duration-200 hover:border-brand motion-reduce:transition-none sm:p-8"
        >
          <div>
            <StarRating rating={review.rating} />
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
  );
}

function ReviewsGridFallback() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-52 border border-ink/10 bg-paper motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <>
      <PageBanner
        title="Client Reviews"
        subtitle="Reflections from collectors and interior collaborators."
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
            subtitle="Impressions on brushwork, colour balance, framing, and delivery."
          />

          <Suspense fallback={<ReviewsGridFallback />}>
            <ApprovedReviewsGrid />
          </Suspense>
        </div>
      </section>
    </>
  );
}
