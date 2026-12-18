import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { Star } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { REVIEWS_LIST } from "@/lib/pages-data";
import { createClient } from "@/lib/supabase/server";
import type { ReviewRow } from "@/types/database";

export const metadata: Metadata = {
  title: "Reviews | Crimson Canvas",
  description:
    "Read collector and interior designer reflections on Crimson Canvas paintings and framing.",
};

const STAR_SLOTS = [1, 2, 3, 4, 5] as const;

type PublicReviewItem = Pick<
  ReviewRow,
  "id" | "reviewer_name" | "reviewer_role" | "rating" | "comment"
>;

function StarRating({ rating }: { rating: number }) {
  return (
    <div
      role="img"
      aria-label={`Rated ${rating} out of 5 stars`}
      className="flex items-center gap-1"
    >
      {STAR_SLOTS.map((slot) => (
        <Star
          key={slot}
          aria-hidden="true"
          className={`h-4 w-4 ${
            slot <= rating ? "fill-brand text-brand" : "text-ink/25"
          }`}
        />
      ))}
    </div>
  );
}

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
  let dbReviews: PublicReviewItem[] = [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select("id, reviewer_name, reviewer_role, rating, comment")
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (!error && data && data.length > 0) {
      dbReviews = data as PublicReviewItem[];
    }
  } catch {
    dbReviews = [];
  }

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
              <p className="mt-4 text-sm leading-relaxed text-ink/85 sm:text-base">
                &ldquo;{review.comment}&rdquo;
              </p>
            </div>

            <div className="mt-6 flex items-center gap-3.5 border-t border-ink/10 pt-4">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white font-heading text-sm font-bold text-brand"
              >
                {getReviewerInitials(review.reviewer_name)}
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-base font-bold uppercase tracking-wide text-ink">
                  {review.reviewer_name}
                </h2>
                {review.reviewer_role ? (
                  <p className="text-xs text-ink/65">{review.reviewer_role}</p>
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
