"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type {
  ReviewFieldName,
  ReviewSubmitResponse,
} from "@/lib/reviews-validation";

interface ProductReviewFormProps {
  productId: string;
  defaultName: string;
}

const STAR_OPTIONS = [1, 2, 3, 4, 5] as const;
const REVIEW_TIMEOUT_MS = 15_000;

const inputClasses =
  "mt-1.5 block w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:opacity-60";

/**
 * Review submission form shown strictly to verified buyers of the painting.
 */
export function ProductReviewForm({
  productId,
  defaultName,
}: ProductReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState<number>(5);
  const [reviewerName, setReviewerName] = useState(defaultName);
  const [reviewerRole, setReviewerRole] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ReviewFieldName, string>>
  >({});

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPending = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearPending();
      setIsSubmitting(false);
    };
  }, [clearPending]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    clearPending();

    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;

    timerRef.current = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REVIEW_TIMEOUT_MS);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          reviewerName,
          reviewerRole,
          comment,
        }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as
        | ReviewSubmitResponse
        | null;

      clearPending();

      if (!response.ok || !data?.ok) {
        setFormError(
          data?.error ?? "Unable to submit your review right now. Please try again."
        );
        setFieldErrors(data?.fieldErrors ?? {});
        setIsSubmitting(false);
        return;
      }

      setSubmittedMessage(
        data.message ?? "Thanks! Your review will appear after approval."
      );
      setIsSubmitting(false);
      router.refresh();
    } catch (err) {
      clearPending();
      if (
        timedOut ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        setFormError("Submission timed out. Please try again.");
      } else {
        setFormError("Network error while submitting your review. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  if (submittedMessage) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-start gap-2.5 border-l-4 border-emerald-600 bg-emerald-50 p-5 text-sm text-emerald-950"
      >
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <p className="font-medium">{submittedMessage}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 border border-ink/10 bg-paper p-5 sm:p-6"
    >
      <div>
        <h3 className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
          Write a Collector Review
        </h3>
        <p className="mt-1 text-xs text-ink/70">
          Verified purchase. Reviews appear publicly once approved by our studio.
        </p>
      </div>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-l-4 border-brand bg-white p-3.5 text-sm text-ink"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="font-medium">{formError}</p>
        </div>
      ) : null}

      <fieldset>
        <legend className="font-heading text-xs font-semibold uppercase tracking-wider text-ink">
          Your Rating *
        </legend>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {STAR_OPTIONS.map((value) => {
            const active = value <= rating;
            const selected = value === rating;
            return (
              <button
                key={value}
                type="button"
                disabled={isSubmitting}
                aria-pressed={selected}
                aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                onClick={() => setRating(value)}
                className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 border px-3 py-2 font-heading text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60 ${
                  selected
                    ? "border-brand bg-white text-brand-text"
                    : "border-ink/20 bg-white text-ink/75 hover:border-brand"
                }`}
              >
                <Star
                  aria-hidden="true"
                  className={`h-4 w-4 ${
                    active ? "fill-brand text-brand" : "text-ink/30"
                  }`}
                />
                <span>{value}</span>
              </button>
            );
          })}
        </div>
        {fieldErrors.rating ? (
          <p className="mt-1 text-xs font-medium text-brand">
            {fieldErrors.rating}
          </p>
        ) : null}
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="review-display-name"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Display Name *
          </label>
          <input
            id="review-display-name"
            type="text"
            required
            maxLength={80}
            disabled={isSubmitting}
            value={reviewerName}
            onChange={(event) => setReviewerName(event.target.value)}
            aria-invalid={Boolean(fieldErrors.reviewerName)}
            aria-describedby={
              fieldErrors.reviewerName ? "review-name-error" : undefined
            }
            placeholder="Name shown with your review"
            className={inputClasses}
          />
          {fieldErrors.reviewerName ? (
            <p
              id="review-name-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {fieldErrors.reviewerName}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="review-role"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            City or Role (Optional)
          </label>
          <input
            id="review-role"
            type="text"
            maxLength={60}
            disabled={isSubmitting}
            value={reviewerRole}
            onChange={(event) => setReviewerRole(event.target.value)}
            aria-invalid={Boolean(fieldErrors.reviewerRole)}
            aria-describedby={
              fieldErrors.reviewerRole ? "review-role-error" : undefined
            }
            placeholder="e.g. Pune · Collector"
            className={inputClasses}
          />
          {fieldErrors.reviewerRole ? (
            <p
              id="review-role-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {fieldErrors.reviewerRole}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor="review-comment"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Your Review *
        </label>
        <textarea
          id="review-comment"
          rows={4}
          required
          maxLength={1000}
          disabled={isSubmitting}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          aria-invalid={Boolean(fieldErrors.comment)}
          aria-describedby={
            fieldErrors.comment ? "review-comment-error" : undefined
          }
          placeholder="Share your thoughts on colour, texture, framing, or delivery..."
          className={inputClasses}
        />
        {fieldErrors.comment ? (
          <p
            id="review-comment-error"
            className="mt-1 text-xs font-medium text-brand"
          >
            {fieldErrors.comment}
          </p>
        ) : null}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Submitting..." : "Submit Review"}
      </Button>
    </form>
  );
}
