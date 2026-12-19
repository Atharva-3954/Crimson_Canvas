import { z } from "zod";
import {
  isLowQualityOrSpamText,
  normalizeMultiLineText,
  normalizeSingleLineText,
} from "@/lib/text-validation";

const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export type ContactFieldName =
  | "name"
  | "email"
  | "subject"
  | "phone"
  | "message";

export interface ContactApiResponse {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Partial<Record<ContactFieldName, string>>;
}

export const contactFormSchema = z.object({
  name: z
    .string()
    .transform(normalizeSingleLineText)
    .refine((val) => val.length >= 2, {
      message: "Please enter your name (at least 2 characters).",
    })
    .refine((val) => val.length <= 80, {
      message: "Name must be 80 characters or fewer.",
    }),
  email: z
    .string()
    .transform((val) => normalizeSingleLineText(val).toLowerCase())
    .refine((val) => val.length <= 254, {
      message: "Email address is too long.",
    })
    .pipe(z.email("Please enter a valid email address.")),
  subject: z
    .string()
    .transform(normalizeSingleLineText)
    .refine((val) => val.length >= 3, {
      message: "Subject must be at least 3 characters.",
    })
    .refine((val) => val.length <= 120, {
      message: "Subject must be 120 characters or fewer.",
    })
    .superRefine((val, ctx) => {
      const check = isLowQualityOrSpamText(val);
      if (check.spam) {
        ctx.addIssue({
          code: "custom",
          message: check.reason ?? "Please enter a clearer subject.",
        });
      }
    }),
  phone: z
    .string()
    .transform(normalizeSingleLineText)
    .refine((val) => val === "" || PHONE_REGEX.test(val), {
      message: "Enter 7 to 20 phone characters (digits, spaces, +, -, or parentheses).",
    }),
  message: z
    .string()
    .transform(normalizeMultiLineText)
    .refine((val) => val.length >= 10, {
      message: "Message must be at least 10 characters.",
    })
    .refine((val) => val.length <= 2000, {
      message: "Message must be 2000 characters or fewer.",
    })
    .superRefine((val, ctx) => {
      const check = isLowQualityOrSpamText(val);
      if (check.spam) {
        ctx.addIssue({
          code: "custom",
          message: check.reason ?? "Please write a genuine inquiry message.",
        });
      }
    }),
});
