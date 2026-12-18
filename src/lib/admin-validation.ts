import { z } from "zod";

export const ADMIN_PRODUCTS_PAGE_SIZE = 10;
export const ADMIN_LOW_STOCK_THRESHOLD = 3;
export const PRODUCT_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const PRODUCT_IMAGE_MAX_MB_LABEL = "2 MB";
export const MAX_PRODUCT_PRICE_INR = 10_000_000;
export const MAX_PRODUCT_STOCK = 10_000;

export const ALLOWED_PRODUCT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedProductImageMime =
  (typeof ALLOWED_PRODUCT_IMAGE_MIME_TYPES)[number];

const MIME_TO_EXTENSION: Record<AllowedProductImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RUPEE_DECIMAL_REGEX = /^\d{1,8}(?:\.\d{1,2})?$/;
const WHOLE_NUMBER_REGEX = /^\d+$/;

/**
 * Checks whether an ID is a valid UUID string.
 */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

/**
 * Converts a rupee string (up to 2 decimal places) into exact integer paise
 * without IEEE-754 floating-point arithmetic.
 */
export function parseRupeesToPaise(input: string): number | null {
  const trimmed = input.trim();
  if (!RUPEE_DECIMAL_REGEX.test(trimmed)) {
    return null;
  }

  const [wholePart, fracPart = ""] = trimmed.split(".");
  const whole = Number.parseInt(wholePart, 10);
  const fraction = Number.parseInt(fracPart.padEnd(2, "0"), 10);

  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(fraction)) {
    return null;
  }

  const paise = whole * 100 + fraction;
  if (
    !Number.isSafeInteger(paise) ||
    paise <= 0 ||
    paise > MAX_PRODUCT_PRICE_INR * 100
  ) {
    return null;
  }

  return paise;
}

/**
 * Formats integer paise back into a clean decimal rupee string for form inputs.
 */
export function formatPaiseToInputString(paise: number): string {
  const safe = Math.max(0, Math.round(paise));
  const whole = Math.floor(safe / 100);
  const remainder = safe % 100;
  if (remainder === 0) {
    return String(whole);
  }
  return `${whole}.${String(remainder).padStart(2, "0")}`;
}

/**
 * Parses a whole-number stock string into a bounded non-negative integer.
 */
export function parseStockCount(input: string): number | null {
  const trimmed = input.trim();
  if (!WHOLE_NUMBER_REGEX.test(trimmed)) {
    return null;
  }
  const stock = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(stock) || stock < 0 || stock > MAX_PRODUCT_STOCK) {
    return null;
  }
  return stock;
}

/**
 * Builds a clean URL slug from an artwork title (used only for new products).
 */
export function slugifyTitle(title: string): string {
  const normalized = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/g, "");

  return normalized || "artwork";
}

export const adminProductFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(120, "Title must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(2000, "Description must be 2000 characters or fewer."),
  category: z
    .string()
    .trim()
    .min(2, "Category must be at least 2 characters.")
    .max(60, "Category must be 60 characters or fewer."),
  priceInr: z
    .string()
    .trim()
    .min(1, "Enter a price in ₹.")
    .refine((value) => parseRupeesToPaise(value) !== null, {
      message: `Enter a valid positive amount up to ₹${MAX_PRODUCT_PRICE_INR.toLocaleString("en-IN")} (max 2 decimals).`,
    }),
  stock: z
    .string()
    .trim()
    .min(1, "Enter available stock.")
    .refine((value) => parseStockCount(value) !== null, {
      message: `Enter a whole number between 0 and ${MAX_PRODUCT_STOCK.toLocaleString("en-IN")}.`,
    }),
  isActive: z.boolean(),
});

export interface ValidatedProductImage {
  ok: true;
  extension: string;
  mimeType: AllowedProductImageMime;
}

export interface InvalidProductImage {
  ok: false;
  error: string;
}

function matchesJpegMagic(buffer: Buffer): boolean {
  return (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
}

function matchesPngMagic(buffer: Buffer): boolean {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buffer.length < pngSig.length) {
    return false;
  }
  return pngSig.every((byte, idx) => buffer[idx] === byte);
}

function matchesWebpMagic(buffer: Buffer): boolean {
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

/**
 * Validates image MIME type, size limit, and file magic bytes on the server.
 */
export function validateProductImageBuffer(
  buffer: Buffer,
  mimeType: string,
  size: number
): ValidatedProductImage | InvalidProductImage {
  if (size <= 0 || buffer.length <= 0) {
    return { ok: false, error: "Selected image file is empty." };
  }

  if (
    size > PRODUCT_IMAGE_MAX_BYTES ||
    buffer.length > PRODUCT_IMAGE_MAX_BYTES
  ) {
    return {
      ok: false,
      error: `Image must be under ${PRODUCT_IMAGE_MAX_MB_LABEL}.`,
    };
  }

  if (
    !ALLOWED_PRODUCT_IMAGE_MIME_TYPES.includes(
      mimeType as AllowedProductImageMime
    )
  ) {
    return {
      ok: false,
      error: "Only JPG, PNG, or WebP images are allowed.",
    };
  }

  const typedMime = mimeType as AllowedProductImageMime;
  const isValidBytes =
    (typedMime === "image/jpeg" && matchesJpegMagic(buffer)) ||
    (typedMime === "image/png" && matchesPngMagic(buffer)) ||
    (typedMime === "image/webp" && matchesWebpMagic(buffer));

  if (!isValidBytes) {
    return {
      ok: false,
      error: "Image file contents do not match JPG, PNG, or WebP format.",
    };
  }

  return {
    ok: true,
    extension: MIME_TO_EXTENSION[typedMime],
    mimeType: typedMime,
  };
}

/**
 * Parses URL search and page parameters safely for the admin products table.
 */
export function parseAdminProductsQuery(params: {
  q?: string | string[];
  page?: string | string[];
}): { query: string; page: number } {
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const rawPage = Array.isArray(params.page) ? params.page[0] : params.page;

  const query = typeof rawQuery === "string" ? rawQuery.trim().slice(0, 80) : "";

  let page = 1;
  if (typeof rawPage === "string" && /^\d+$/.test(rawPage.trim())) {
    const parsed = Number.parseInt(rawPage.trim(), 10);
    if (Number.isSafeInteger(parsed) && parsed >= 1) {
      page = Math.min(parsed, 1000);
    }
  }

  return { query, page };
}
