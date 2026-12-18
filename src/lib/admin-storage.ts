import "server-only";

import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AllowedProductImageMime } from "@/lib/admin-validation";

export const PRODUCT_IMAGES_BUCKET = "product-images";
const PUBLIC_BUCKET_PATH_PREFIX = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;

export interface UploadProductImageResult {
  ok: true;
  objectKey: string;
  publicUrl: string;
}

export interface UploadProductImageFailure {
  ok: false;
  error: string;
}

/**
 * Extracts a safe bucket object key only when the URL points strictly to the
 * configured Supabase Storage `product-images` public bucket.
 */
export function extractProductBucketObjectKey(
  storedImagePath: string
): string | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl || !storedImagePath) {
    return null;
  }

  try {
    const supabaseOrigin = new URL(supabaseUrl).origin;
    const parsed = new URL(storedImagePath);
    if (parsed.origin !== supabaseOrigin) {
      return null;
    }

    if (!parsed.pathname.startsWith(PUBLIC_BUCKET_PATH_PREFIX)) {
      return null;
    }

    const encodedKey = parsed.pathname.slice(PUBLIC_BUCKET_PATH_PREFIX.length);
    const decodedKey = decodeURIComponent(encodedKey).replace(/^\/+/, "");
    if (!decodedKey || decodedKey.includes("..")) {
      return null;
    }

    return decodedKey;
  } catch {
    return null;
  }
}

/**
 * Uploads a validated product image buffer to the `product-images` bucket.
 */
export async function uploadProductImage({
  supabase,
  buffer,
  mimeType,
  extension,
  slugHint,
}: {
  supabase: SupabaseClient;
  buffer: Buffer;
  mimeType: AllowedProductImageMime;
  extension: string;
  slugHint: string;
}): Promise<UploadProductImageResult | UploadProductImageFailure> {
  const safeHint = slugHint.replace(/[^a-z0-9-]/g, "").slice(0, 48) || "art";
  const uniqueSuffix = crypto.randomUUID().slice(0, 12);
  const objectKey = `paintings/${safeHint}-${uniqueSuffix}.${extension}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(objectKey, buffer, {
      contentType: mimeType,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    console.error("[admin-storage] Image upload failed:", {
      message: error.message,
    });
    return {
      ok: false,
      error: "Could not upload the painting image. Please try again.",
    };
  }

  const { data } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(objectKey);

  return {
    ok: true,
    objectKey,
    publicUrl: data.publicUrl,
  };
}

/**
 * Deletes an object by exact key (used to roll back a fresh upload on DB failure).
 */
export async function removeUploadedObjectKey(
  supabase: SupabaseClient,
  objectKey: string
): Promise<void> {
  if (!objectKey || objectKey.includes("..")) {
    return;
  }

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove([objectKey]);

  if (error) {
    console.error("[admin-storage] Upload rollback removal failed:", {
      message: error.message,
    });
  }
}

/**
 * Deletes a previously stored image ONLY if its URL lives in `product-images`.
 * Local `public/images/...` assets and unrelated URLs are safely ignored.
 */
export async function removeOldProductImageIfManaged(
  supabase: SupabaseClient,
  previousImagePath: string
): Promise<void> {
  const objectKey = extractProductBucketObjectKey(previousImagePath);
  if (!objectKey) {
    return;
  }

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove([objectKey]);

  if (error) {
    console.error("[admin-storage] Old image cleanup failed:", {
      message: error.message,
    });
  }
}
