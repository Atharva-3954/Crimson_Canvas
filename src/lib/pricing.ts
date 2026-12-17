import type { CouponRow } from "@/types/database";

export const SHIPPING_FLAT_PAISE = 15000; // ₹150
export const FREE_SHIPPING_THRESHOLD_PAISE = 500000; // Free above ₹5,000

/**
 * Calculates shipping cost in paise based on subtotal before any coupon discount.
 */
export function calculateShippingPaise(subtotalBeforeDiscountPaise: number): number {
  if (!Number.isFinite(subtotalBeforeDiscountPaise) || subtotalBeforeDiscountPaise <= 0) {
    return 0;
  }
  return subtotalBeforeDiscountPaise > FREE_SHIPPING_THRESHOLD_PAISE
    ? 0
    : SHIPPING_FLAT_PAISE;
}

/**
 * Calculates coupon discount in paise, capped so it never exceeds the subtotal.
 */
export function calculateCouponDiscountPaise(
  coupon: Pick<CouponRow, "discount_type" | "discount_value">,
  subtotalPaise: number
): number {
  if (!Number.isFinite(subtotalPaise) || subtotalPaise <= 0) {
    return 0;
  }

  const rawDiscount =
    coupon.discount_type === "percent"
      ? Math.round((subtotalPaise * coupon.discount_value) / 100)
      : coupon.discount_value;

  return Math.max(0, Math.min(subtotalPaise, rawDiscount));
}
