import { z } from "zod";
import {
  isLowQualityOrSpamText,
  normalizeMultiLineText,
  normalizeSingleLineText,
} from "@/lib/text-validation";

export const QUALIFYING_REVIEW_ORDER_STATUSES = [
  "paid",
  "processing",
  "shipped",
  "delivered",
] as const;

export type ReviewFieldName =
  | "rating"
  | "reviewerName"
  | "reviewerRole"
  | "comment";

export interface ReviewSubmitResponse {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Partial<Record<ReviewFieldName, string>>;
}

export interface PublicProductReviewItem {
  id: string;
  reviewerName: string;
  reviewerRole: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PublicStudioReviewItem extends PublicProductReviewItem {
  productTitle: string | null;
  productSlug: string | null;
}

export type ProductReviewEligibility =
  | { status: "anonymous" }
  | { status: "not_eligible" }
  | { status: "already_reviewed"; isApproved: boolean }
  | { status: "eligible"; defaultName: string };

export const reviewSubmissionSchema = z.object({
  productId: z.string().trim().uuid("Invalid painting identifier."),
  rating: z
    .number()
    .int("Choose a whole star rating from 1 to 5.")
    .min(1, "Please select a rating between 1 and 5 stars.")
    .max(5, "Rating cannot exceed 5 stars."),
  reviewerName: z
    .string()
    .transform(normalizeSingleLineText)
    .refine((val) => val.length >= 2, {
      message: "Display name must be at least 2 characters.",
    })
    .refine((val) => val.length <= 80, {
      message: "Display name must be 80 characters or fewer.",
    })
    .superRefine((val, ctx) => {
      const check = isLowQualityOrSpamText(val);
      if (check.spam) {
        ctx.addIssue({
          code: "custom",
          message: check.reason ?? "Please enter a valid display name.",
        });
      }
    }),
  reviewerRole: z
    .string()
    .transform(normalizeSingleLineText)
    .refine((val) => val.length <= 60, {
      message: "City or collector note must be 60 characters or fewer.",
    }),
  comment: z
    .string()
    .transform(normalizeMultiLineText)
    .refine((val) => val.length >= 10, {
      message: "Review must be at least 10 characters.",
    })
    .refine((val) => val.length <= 1000, {
      message: "Review must be 1000 characters or fewer.",
    })
    .superRefine((val, ctx) => {
      const check = isLowQualityOrSpamText(val);
      if (check.spam) {
        ctx.addIssue({
          code: "custom",
          message: check.reason ?? "Please write a genuine review.",
        });
      }
    }),
});
