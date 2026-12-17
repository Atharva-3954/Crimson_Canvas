import "server-only";
import { formatPriceInr } from "@/lib/format";
import {
  calculateCouponDiscountPaise,
  calculateShippingPaise,
} from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  CartStoredItem,
  CartSummaryLineItem,
  CartSummaryResponse,
  CartUnavailableItem,
  CouponSummaryState,
  WishlistProductSummary,
  WishlistSummaryResponse,
} from "@/types/cart";
import type { CouponRow, ProductRow } from "@/types/database";

export const MAX_CART_ITEMS = 50;
export const MAX_WISHLIST_ITEMS = 50;
export const MAX_ITEM_QUANTITY = 99;
export const MAX_COUPON_LENGTH = 32;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COUPON_CODE_REGEX = /^[A-Z0-9_-]+$/;

type CartProductRow = Pick<
  ProductRow,
  "id" | "slug" | "title" | "category" | "price_paise" | "stock" | "image_path"
>;

type CouponLookupRow = Pick<
  CouponRow,
  | "id"
  | "code"
  | "discount_type"
  | "discount_value"
  | "min_order_paise"
  | "max_uses"
  | "used_count"
  | "expires_at"
  | "is_active"
>;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

/**
 * Validates cart summary request payload, merges duplicate product IDs, and enforces limits.
 */
export function validateCartRequestBody(
  body: unknown
): ValidationResult<{ items: CartStoredItem[]; couponCode: string }> {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Invalid request body." };
  }

  const record = body as Record<string, unknown>;

  if (!Array.isArray(record.items)) {
    return { ok: false, message: "Cart items must be an array." };
  }

  if (record.items.length > MAX_CART_ITEMS) {
    return {
      ok: false,
      message: `Cart cannot exceed ${MAX_CART_ITEMS} line items.`,
    };
  }

  const mergedQuantities = new Map<string, number>();

  for (const entry of record.items) {
    if (!entry || typeof entry !== "object") {
      return { ok: false, message: "Each cart item must be an object." };
    }

    const item = entry as Record<string, unknown>;
    if (typeof item.productId !== "string" || !UUID_REGEX.test(item.productId)) {
      return { ok: false, message: "Invalid product ID in cart." };
    }

    if (
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_ITEM_QUANTITY
    ) {
      return {
        ok: false,
        message: `Quantities must be whole numbers between 1 and ${MAX_ITEM_QUANTITY}.`,
      };
    }

    const normalizedId = item.productId.toLowerCase();
    const nextQty = Math.min(
      MAX_ITEM_QUANTITY,
      (mergedQuantities.get(normalizedId) ?? 0) + item.quantity
    );
    mergedQuantities.set(normalizedId, nextQty);
  }

  let couponCode = "";
  if (record.couponCode !== undefined && record.couponCode !== null) {
    if (typeof record.couponCode !== "string") {
      return { ok: false, message: "Coupon code must be a string." };
    }
    const trimmed = record.couponCode.trim().toUpperCase();
    if (trimmed.length > MAX_COUPON_LENGTH) {
      return {
        ok: false,
        message: `Coupon code cannot exceed ${MAX_COUPON_LENGTH} characters.`,
      };
    }
    if (trimmed && !COUPON_CODE_REGEX.test(trimmed)) {
      return {
        ok: false,
        message: "Coupon code contains invalid characters.",
      };
    }
    couponCode = trimmed;
  }

  const items: CartStoredItem[] = Array.from(mergedQuantities.entries()).map(
    ([productId, quantity]) => ({ productId, quantity })
  );

  return { ok: true, data: { items, couponCode } };
}

/**
 * Validates wishlist summary request payload and deduplicates product IDs.
 */
export function validateWishlistRequestBody(
  body: unknown
): ValidationResult<{ productIds: string[] }> {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Invalid request body." };
  }

  const record = body as Record<string, unknown>;
  if (!Array.isArray(record.productIds)) {
    return { ok: false, message: "productIds must be an array." };
  }

  if (record.productIds.length > MAX_WISHLIST_ITEMS) {
    return {
      ok: false,
      message: `Wishlist cannot exceed ${MAX_WISHLIST_ITEMS} items.`,
    };
  }

  const seen = new Set<string>();
  const productIds: string[] = [];

  for (const id of record.productIds) {
    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      return { ok: false, message: "Invalid product ID in wishlist." };
    }
    const normalized = id.toLowerCase();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      productIds.push(normalized);
    }
  }

  return { ok: true, data: { productIds } };
}

async function validateCouponOnServer(
  code: string,
  subtotalPaise: number
): Promise<CouponSummaryState> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("coupons")
    .select(
      "id, code, discount_type, discount_value, min_order_paise, max_uses, used_count, expires_at, is_active"
    )
    .eq("code", code)
    .maybeSingle();

  if (error) {
    console.error("Coupon lookup error:", {
      code: error.code,
      message: error.message,
    });
    return {
      applied: false,
      code,
      discountPaise: 0,
      message: "Unable to validate coupon right now.",
    };
  }

  const coupon = data as CouponLookupRow | null;
  if (!coupon) {
    return {
      applied: false,
      code,
      discountPaise: 0,
      message: `Coupon "${code}" was not found.`,
    };
  }

  if (!coupon.is_active) {
    return {
      applied: false,
      code: coupon.code,
      discountPaise: 0,
      message: `Coupon ${coupon.code} is not active.`,
    };
  }

  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) {
    return {
      applied: false,
      code: coupon.code,
      discountPaise: 0,
      message: `Coupon ${coupon.code} has expired.`,
    };
  }

  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return {
      applied: false,
      code: coupon.code,
      discountPaise: 0,
      message: `Coupon ${coupon.code} has reached its usage limit.`,
    };
  }

  if (subtotalPaise < coupon.min_order_paise) {
    return {
      applied: false,
      code: coupon.code,
      discountPaise: 0,
      message: `Coupon ${coupon.code} was removed because it requires a minimum subtotal of ${formatPriceInr(coupon.min_order_paise)}.`,
    };
  }

  const discountPaise = calculateCouponDiscountPaise(coupon, subtotalPaise);

  return {
    applied: true,
    code: coupon.code,
    discountPaise,
    message: `Coupon ${coupon.code} applied.`,
  };
}

/**
 * Computes authoritative cart line items, stock clamping, coupon discount, shipping, and total on the server.
 */
export async function computeCartSummary(
  storedItems: readonly CartStoredItem[],
  couponCode: string
): Promise<CartSummaryResponse> {
  if (storedItems.length === 0) {
    return {
      items: [],
      unavailableItems: [],
      subtotalPaise: 0,
      discountPaise: 0,
      shippingPaise: 0,
      totalPaise: 0,
      coupon: couponCode
        ? {
            applied: false,
            code: couponCode,
            discountPaise: 0,
            message: "Coupon removed because your cart is empty.",
          }
        : null,
    };
  }

  const supabase = await createClient();
  const productIds = storedItems.map((item) => item.productId);

  const { data, error } = await supabase
    .from("products")
    .select("id, slug, title, category, price_paise, stock, image_path")
    .eq("is_active", true)
    .in("id", productIds);

  if (error) {
    console.error("Cart product lookup error:", {
      code: error.code,
      message: error.message,
    });
    throw new Error("PRODUCT_LOOKUP_FAILED");
  }

  const byId = new Map<string, CartProductRow>();
  for (const row of (data ?? []) as CartProductRow[]) {
    byId.set(row.id.toLowerCase(), row);
  }

  const items: CartSummaryLineItem[] = [];
  const unavailableItems: CartUnavailableItem[] = [];

  for (const stored of storedItems) {
    const product = byId.get(stored.productId.toLowerCase());
    if (!product) {
      unavailableItems.push({
        productId: stored.productId,
        title: null,
        reason: "unavailable",
      });
      continue;
    }

    if (product.stock <= 0) {
      unavailableItems.push({
        productId: product.id,
        title: product.title,
        reason: "out_of_stock",
      });
      continue;
    }

    const quantity = Math.min(stored.quantity, product.stock);
    const lineTotalPaise = product.price_paise * quantity;

    items.push({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      category: product.category,
      imagePath: product.image_path,
      unitPricePaise: product.price_paise,
      stock: product.stock,
      quantity,
      requestedQuantity: stored.quantity,
      quantityClamped: stored.quantity > product.stock,
      lineTotalPaise,
    });
  }

  const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const shippingPaise = calculateShippingPaise(subtotalPaise);

  let coupon: CouponSummaryState | null = null;
  if (couponCode) {
    if (subtotalPaise <= 0) {
      coupon = {
        applied: false,
        code: couponCode,
        discountPaise: 0,
        message: `Coupon ${couponCode} was removed because no available items remain in your cart.`,
      };
    } else {
      coupon = await validateCouponOnServer(couponCode, subtotalPaise);
    }
  }

  const discountPaise = coupon?.applied ? coupon.discountPaise : 0;
  const totalPaise = Math.max(0, subtotalPaise - discountPaise) + shippingPaise;

  return {
    items,
    unavailableItems,
    subtotalPaise,
    discountPaise,
    shippingPaise,
    totalPaise,
    coupon,
  };
}

/**
 * Fetches current active product metadata for wishlist IDs using the publishable key.
 */
export async function computeWishlistSummary(
  productIds: readonly string[]
): Promise<WishlistSummaryResponse> {
  if (productIds.length === 0) {
    return { items: [], unavailableIds: [] };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, slug, title, category, price_paise, stock, image_path")
    .eq("is_active", true)
    .in("id", [...productIds]);

  if (error) {
    console.error("Wishlist product lookup error:", {
      code: error.code,
      message: error.message,
    });
    throw new Error("WISHLIST_LOOKUP_FAILED");
  }

  const byId = new Map<string, CartProductRow>();
  for (const row of (data ?? []) as CartProductRow[]) {
    byId.set(row.id.toLowerCase(), row);
  }

  const items: WishlistProductSummary[] = [];
  const unavailableIds: string[] = [];

  for (const id of productIds) {
    const product = byId.get(id.toLowerCase());
    if (!product) {
      unavailableIds.push(id);
      continue;
    }

    items.push({
      id: product.id,
      slug: product.slug,
      title: product.title,
      category: product.category,
      pricePaise: product.price_paise,
      stock: product.stock,
      imagePath: product.image_path,
    });
  }

  return { items, unavailableIds };
}
