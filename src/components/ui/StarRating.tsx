import { Star } from "lucide-react";

const STAR_SLOTS = [1, 2, 3, 4, 5] as const;

interface StarRatingProps {
  rating: number;
  sizeClass?: string;
}

/**
 * Accessible read-only 5-star rating indicator.
 */
export function StarRating({
  rating,
  sizeClass = "h-4 w-4",
}: StarRatingProps) {
  const safe = Math.max(0, Math.min(5, rating));
  const rounded = Math.round(safe);
  const label = Number.isInteger(safe)
    ? `Rated ${safe} out of 5 stars`
    : `Rated ${safe.toFixed(1)} out of 5 stars`;

  return (
    <div role="img" aria-label={label} className="inline-flex items-center gap-1">
      {STAR_SLOTS.map((slot) => (
        <Star
          key={slot}
          aria-hidden="true"
          className={`${sizeClass} ${
            slot <= rounded ? "fill-brand text-brand" : "text-ink/25"
          }`}
        />
      ))}
    </div>
  );
}
