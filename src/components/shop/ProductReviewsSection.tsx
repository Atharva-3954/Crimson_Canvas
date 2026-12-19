import { CheckCircle2 } from "lucide-react";
import { ProductReviewForm } from "@/components/shop/ProductReviewForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StarRating } from "@/components/ui/StarRating";
import {
  getApprovedProductReviews,
  getProductReviewEligibility,
} from "@/lib/reviews";

interface ProductReviewsSectionProps {
  productId: string;
}

function formatReviewDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Displays approved collector reviews, average rating, and the buyer review form when eligible.
 */
export async function ProductReviewsSection({
  productId,
}: ProductReviewsSectionProps) {
  const [{ reviews, averageRating, totalCount }, eligibility] =
    await Promise.all([
      getApprovedProductReviews(productId),
      getProductReviewEligibility(productId),
    ]);

  return (
    <div className="mt-14 space-y-8 border-t border-ink/10 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          title="Collector Reviews"
          subtitle="Verified feedback from buyers of this artwork."
        />

        <div className="flex items-center gap-3 border border-ink/10 bg-paper px-4 py-2.5">
          {totalCount > 0 ? (
            <>
              <StarRating rating={averageRating} />
              <span className="font-heading text-sm font-bold text-ink">
                {averageRating.toFixed(1)} / 5
              </span>
              <span className="text-xs text-ink/65">
                ({totalCount} {totalCount === 1 ? "review" : "reviews"})
              </span>
            </>
          ) : (
            <span className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/65">
              0 approved reviews yet
            </span>
          )}
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="border border-ink/10 bg-paper p-6 text-sm text-ink/75">
          No collector reviews have been published for this painting yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="flex min-w-0 flex-col justify-between border border-ink/10 bg-paper p-5 sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <StarRating rating={review.rating} />
                  <span className="text-xs text-ink/55">
                    {formatReviewDate(review.createdAt)}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/85">
                  {review.comment}
                </p>
              </div>

              <div className="mt-4 border-t border-ink/10 pt-3">
                <p className="font-heading text-sm font-bold uppercase tracking-wide text-ink">
                  {review.reviewerName}
                </p>
                {review.reviewerRole ? (
                  <p className="text-xs text-ink/65">{review.reviewerRole}</p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {eligibility.status === "eligible" ? (
        <ProductReviewForm
          productId={productId}
          defaultName={eligibility.defaultName}
        />
      ) : eligibility.status === "already_reviewed" ? (
        <div
          role="status"
          className="flex items-start gap-2.5 border-l-4 border-brand bg-paper p-4 text-sm text-ink/85"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p>
            {eligibility.isApproved
              ? "You have already reviewed this painting."
              : "Thanks! Your review has been submitted and will appear after approval."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
