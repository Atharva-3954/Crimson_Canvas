"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  EyeOff,
  Star,
  Trash2,
} from "lucide-react";
import {
  deleteReviewAction,
  setReviewApprovalAction,
} from "@/lib/admin-operations-actions";
import { formatAdminDate } from "@/lib/admin-ui";
import type { AdminReviewsPageData } from "@/types/admin";

interface AdminReviewsListProps {
  data: AdminReviewsPageData;
}

const STAR_SLOTS = [1, 2, 3, 4, 5] as const;

/**
 * Moderation queue for collector reviews: approve, unapprove, or delete.
 */
export function AdminReviewsList({ data }: AdminReviewsListProps) {
  const router = useRouter();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleToggleApproval = (reviewId: string, approve: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await setReviewApprovalAction(reviewId, approve);
      if (result.status === "success") {
        setFeedback({
          type: "success",
          text: result.message ?? "Review updated.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: result.message ?? "Could not update review.",
        });
      }
    });
  };

  const handleDelete = (reviewId: string) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteReviewAction(reviewId);
      if (result.status === "success") {
        setConfirmDeleteId(null);
        setFeedback({
          type: "success",
          text: result.message ?? "Review deleted.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: result.message ?? "Could not delete review.",
        });
      }
    });
  };

  const tabs: Array<{ key: AdminReviewsPageData["filter"]; label: string }> = [
    { key: "all", label: "All Reviews" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={
                tab.key === "all"
                  ? "/admin/reviews"
                  : `/admin/reviews?filter=${tab.key}`
              }
              className={`border px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider transition-colors ${
                data.filter === tab.key
                  ? "border-brand bg-brand text-white"
                  : "border-ink/20 bg-white text-ink/80 hover:border-brand hover:text-brand"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <p className="text-xs text-ink/60">
          Only approved reviews appear on the public Reviews page.
        </p>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 border-l-4 p-4 text-sm ${
            feedback.type === "error"
              ? "border-brand bg-paper text-ink"
              : "border-emerald-600 bg-emerald-50 text-emerald-950"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
          )}
          <p className="font-medium">{feedback.text}</p>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <div className="border border-ink/10 bg-paper p-8 text-center">
          <p className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
            No reviews found
          </p>
          <p className="mt-1 text-sm text-ink/70">
            Submitted collector reviews will appear here for moderation.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((review) => {
            const isConfirmingDelete = confirmDeleteId === review.id;
            return (
              <article
                key={review.id}
                className="border border-ink/10 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-wider ${
                          review.is_approved
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {review.is_approved ? "Approved" : "Pending"}
                      </span>

                      <div
                        role="img"
                        aria-label={`Rated ${review.rating} out of 5 stars`}
                        className="flex items-center gap-0.5"
                      >
                        {STAR_SLOTS.map((slot) => (
                          <Star
                            key={slot}
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 ${
                              slot <= review.rating
                                ? "fill-brand text-brand"
                                : "text-ink/25"
                            }`}
                          />
                        ))}
                      </div>

                      <span className="text-xs text-ink/55">
                        {formatAdminDate(review.created_at)}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-heading text-base font-bold uppercase tracking-wide text-ink">
                        {review.reviewer_name}
                      </h2>
                      {review.reviewer_role ? (
                        <p className="text-xs text-ink/60">
                          {review.reviewer_role}
                        </p>
                      ) : null}
                    </div>

                    <p className="text-sm leading-relaxed text-ink/85">
                      &ldquo;{review.comment}&rdquo;
                    </p>

                    {review.product_title && review.product_slug ? (
                      <p className="text-xs text-ink/65">
                        Artwork:{" "}
                        <Link
                          href={`/shop/${review.product_slug}`}
                          className="font-medium text-brand hover:underline"
                        >
                          {review.product_title}
                        </Link>
                      </p>
                    ) : null}
                  </div>

                  {/* Moderation controls */}
                  <div className="shrink-0">
                    {isConfirmingDelete ? (
                      <div className="bg-paper p-3">
                        <p className="text-xs font-medium text-ink">
                          Permanently delete review?
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(review.id)}
                            className="cursor-pointer bg-brand px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-white hover:bg-ink disabled:opacity-50"
                          >
                            {isPending ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer border border-ink/20 bg-white px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {review.is_approved ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleToggleApproval(review.id, false)
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                          >
                            <EyeOff
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Unapprove</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleToggleApproval(review.id, true)
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 border border-brand bg-brand px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-ink hover:bg-ink disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setConfirmDeleteId(review.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 border border-brand/30 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
