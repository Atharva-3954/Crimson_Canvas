import { z } from "zod";

export const checkoutFormSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name cannot exceed 80 characters."),
  customerEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254, "Email address is too long."),
  customerPhone: z
    .string()
    .trim()
    .regex(
      /^[0-9+\-\s()]{7,20}$/,
      "Enter a valid phone number (7 to 20 digits)."
    ),
  addressLine1: z
    .string()
    .trim()
    .min(5, "Street address must be at least 5 characters.")
    .max(150, "Street address is too long."),
  city: z
    .string()
    .trim()
    .min(2, "City is required.")
    .max(80, "City name is too long."),
  state: z
    .string()
    .trim()
    .min(2, "State is required.")
    .max(80, "State name is too long."),
  postalCode: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9\-\s]{4,12}$/, "Enter a valid postal / PIN code."),
});

export const confirmPaymentSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(4, "Invalid order number.")
    .max(40, "Invalid order number."),
  outcome: z.enum(["pay", "fail"]),
  token: z
    .string()
    .trim()
    .regex(/^[0-9a-f]{64}$/i, "Invalid payment token."),
});
