"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/auth";
import {
  removeOldProductImageIfManaged,
  removeUploadedObjectKey,
  uploadProductImage,
} from "@/lib/admin-storage";
import {
  adminProductFormSchema,
  isValidUuid,
  parseRupeesToPaise,
  parseStockCount,
  slugifyTitle,
  validateProductImageBuffer,
} from "@/lib/admin-validation";
import { escapeLikePattern } from "@/lib/shop";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AdminDeactivateActionState,
  AdminProductActionState,
  AdminProductFieldName,
} from "@/types/admin";

function readStringField(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw : "";
}

function readCheckboxField(formData: FormData, key: string): boolean {
  const raw = formData.get(key);
  return raw === "on" || raw === "true" || raw === "1";
}

function readImageFile(formData: FormData): File | null {
  const raw = formData.get("image");
  if (typeof File !== "undefined" && raw instanceof File && raw.size > 0) {
    return raw;
  }
  return null;
}

function collectZodFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Partial<Record<AdminProductFieldName, string>> {
  const fieldErrors: Partial<Record<AdminProductFieldName, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (
      typeof key === "string" &&
      !fieldErrors[key as AdminProductFieldName]
    ) {
      fieldErrors[key as AdminProductFieldName] = issue.message;
    }
  }
  return fieldErrors;
}

async function verifyAdminUser() {
  const user = await getVerifiedUser();
  if (!user || user.role !== "admin") {
    return null;
  }
  return user;
}

async function generateUniqueProductSlug(title: string): Promise<string> {
  const supabase = createAdminClient();
  const baseSlug = slugifyTitle(title);
  const escaped = escapeLikePattern(baseSlug);

  const { data, error } = await supabase
    .from("products")
    .select("slug")
    .or(`slug.eq.${baseSlug},slug.like.${escaped}-%`);

  if (error || !data) {
    return `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
  }

  const existingSlugs = new Set(data.map((row) => row.slug));
  if (!existingSlugs.has(baseSlug)) {
    return baseSlug;
  }

  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const candidate = `${baseSlug}-${suffix}`;
    if (!existingSlugs.has(candidate)) {
      return candidate;
    }
  }

  return `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
}

function revalidateProductRoutes(slug: string, productId?: string): void {
  revalidatePath("/shop");
  revalidatePath(`/shop/${slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  if (productId) {
    revalidatePath(`/admin/products/${productId}/edit`);
  }
}

/**
 * Creates a new painting product with server-side validation and image upload.
 */
export async function createProductAction(
  _prevState: AdminProductActionState,
  formData: FormData
): Promise<AdminProductActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to add paintings.",
    };
  }

  const parsedFields = adminProductFormSchema.safeParse({
    title: readStringField(formData, "title"),
    description: readStringField(formData, "description"),
    category: readStringField(formData, "category"),
    priceInr: readStringField(formData, "priceInr"),
    stock: readStringField(formData, "stock"),
    isActive: readCheckboxField(formData, "isActive"),
  });

  const fieldErrors = parsedFields.success
    ? {}
    : collectZodFieldErrors(parsedFields.error.issues);

  const imageFile = readImageFile(formData);
  if (!imageFile) {
    fieldErrors.image = "Please upload a JPG, PNG, or WebP painting image.";
  }

  if (!parsedFields.success || !imageFile) {
    return {
      status: "error",
      message: "Please fix the highlighted fields before saving.",
      fieldErrors,
    };
  }

  const imageBuffer = Buffer.from(await imageFile.arrayBuffer());
  const imageCheck = validateProductImageBuffer(
    imageBuffer,
    imageFile.type,
    imageFile.size
  );

  if (!imageCheck.ok) {
    return {
      status: "error",
      message: "Please fix the highlighted fields before saving.",
      fieldErrors: { image: imageCheck.error },
    };
  }

  const pricePaise = parseRupeesToPaise(parsedFields.data.priceInr);
  const stockCount = parseStockCount(parsedFields.data.stock);
  if (pricePaise === null || stockCount === null) {
    return {
      status: "error",
      message: "Invalid price or stock value.",
      fieldErrors: {
        ...(pricePaise === null ? { priceInr: "Enter a valid price in ₹." } : {}),
        ...(stockCount === null ? { stock: "Enter a valid whole number." } : {}),
      },
    };
  }

  const supabase = createAdminClient();
  const slug = await generateUniqueProductSlug(parsedFields.data.title);

  const uploadResult = await uploadProductImage({
    supabase,
    buffer: imageBuffer,
    mimeType: imageCheck.mimeType,
    extension: imageCheck.extension,
    slugHint: slug,
  });

  if (!uploadResult.ok) {
    return {
      status: "error",
      message: uploadResult.error,
      fieldErrors: { image: uploadResult.error },
    };
  }

  const { error: insertError } = await supabase.from("products").insert({
    slug,
    title: parsedFields.data.title,
    description: parsedFields.data.description,
    category: parsedFields.data.category,
    price_paise: pricePaise,
    stock: stockCount,
    image_path: uploadResult.publicUrl,
    is_active: parsedFields.data.isActive,
  });

  if (insertError) {
    console.error("[admin-products] Create failed:", {
      code: insertError.code,
      message: insertError.message,
    });
    await removeUploadedObjectKey(supabase, uploadResult.objectKey);
    return {
      status: "error",
      message: "Unable to save this painting right now. Please try again.",
    };
  }

  revalidateProductRoutes(slug);
  redirect("/admin/products?saved=created");
}

/**
 * Updates an existing product while keeping its slug unchanged.
 * When a new image is uploaded: uploads new image first, updates DB, then removes old image;
 * if the DB update fails, removes the new upload instead.
 */
export async function updateProductAction(
  productId: string,
  _prevState: AdminProductActionState,
  formData: FormData
): Promise<AdminProductActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to update paintings.",
    };
  }

  if (!isValidUuid(productId)) {
    return {
      status: "error",
      message: "Invalid painting identifier.",
    };
  }

  const parsedFields = adminProductFormSchema.safeParse({
    title: readStringField(formData, "title"),
    description: readStringField(formData, "description"),
    category: readStringField(formData, "category"),
    priceInr: readStringField(formData, "priceInr"),
    stock: readStringField(formData, "stock"),
    isActive: readCheckboxField(formData, "isActive"),
  });

  if (!parsedFields.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields before saving.",
      fieldErrors: collectZodFieldErrors(parsedFields.error.issues),
    };
  }

  const pricePaise = parseRupeesToPaise(parsedFields.data.priceInr);
  const stockCount = parseStockCount(parsedFields.data.stock);
  if (pricePaise === null || stockCount === null) {
    return {
      status: "error",
      message: "Invalid price or stock value.",
    };
  }

  const supabase = createAdminClient();
  const { data: existingProduct, error: lookupError } = await supabase
    .from("products")
    .select("id, slug, image_path")
    .eq("id", productId.trim())
    .maybeSingle();

  if (lookupError) {
    console.error("[admin-products] Lookup before update failed:", {
      code: lookupError.code,
      message: lookupError.message,
    });
    return {
      status: "error",
      message: "Unable to load this painting right now. Please try again.",
    };
  }

  if (!existingProduct) {
    return {
      status: "error",
      message: "This painting no longer exists.",
    };
  }

  let newUpload: { objectKey: string; publicUrl: string } | null = null;
  const imageFile = readImageFile(formData);

  if (imageFile) {
    const imageBuffer = Buffer.from(await imageFile.arrayBuffer());
    const imageCheck = validateProductImageBuffer(
      imageBuffer,
      imageFile.type,
      imageFile.size
    );

    if (!imageCheck.ok) {
      return {
        status: "error",
        message: "Please fix the highlighted fields before saving.",
        fieldErrors: { image: imageCheck.error },
      };
    }

    const uploadResult = await uploadProductImage({
      supabase,
      buffer: imageBuffer,
      mimeType: imageCheck.mimeType,
      extension: imageCheck.extension,
      slugHint: existingProduct.slug,
    });

    if (!uploadResult.ok) {
      return {
        status: "error",
        message: uploadResult.error,
        fieldErrors: { image: uploadResult.error },
      };
    }

    newUpload = {
      objectKey: uploadResult.objectKey,
      publicUrl: uploadResult.publicUrl,
    };
  }

  const { error: updateError } = await supabase
    .from("products")
    .update({
      title: parsedFields.data.title,
      description: parsedFields.data.description,
      category: parsedFields.data.category,
      price_paise: pricePaise,
      stock: stockCount,
      is_active: parsedFields.data.isActive,
      ...(newUpload ? { image_path: newUpload.publicUrl } : {}),
    })
    .eq("id", existingProduct.id);

  if (updateError) {
    console.error("[admin-products] Update failed:", {
      code: updateError.code,
      message: updateError.message,
    });
    if (newUpload) {
      await removeUploadedObjectKey(supabase, newUpload.objectKey);
    }
    return {
      status: "error",
      message: "Unable to save your changes right now. Please try again.",
    };
  }

  if (newUpload && existingProduct.image_path !== newUpload.publicUrl) {
    await removeOldProductImageIfManaged(supabase, existingProduct.image_path);
  }

  revalidateProductRoutes(existingProduct.slug, existingProduct.id);
  redirect("/admin/products?saved=updated");
}

/**
 * Soft-deletes a product by setting `is_active = false` so historical orders remain intact.
 */
export async function deactivateProductAction(
  productId: string
): Promise<AdminDeactivateActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required.",
    };
  }

  if (!isValidUuid(productId)) {
    return {
      status: "error",
      message: "Invalid painting identifier.",
    };
  }

  const supabase = createAdminClient();
  const { data: existingProduct, error: lookupError } = await supabase
    .from("products")
    .select("id, slug, is_active")
    .eq("id", productId.trim())
    .maybeSingle();

  if (lookupError) {
    console.error("[admin-products] Deactivate lookup failed:", {
      code: lookupError.code,
      message: lookupError.message,
    });
    return {
      status: "error",
      message: "Unable to update this painting right now.",
    };
  }

  if (!existingProduct) {
    return {
      status: "error",
      message: "Painting not found.",
    };
  }

  if (!existingProduct.is_active) {
    return {
      status: "success",
      message: "Painting is already inactive.",
    };
  }

  const { error: updateError } = await supabase
    .from("products")
    .update({ is_active: false })
    .eq("id", existingProduct.id);

  if (updateError) {
    console.error("[admin-products] Deactivate update failed:", {
      code: updateError.code,
      message: updateError.message,
    });
    return {
      status: "error",
      message: "Could not mark this painting as inactive. Please try again.",
    };
  }

  revalidateProductRoutes(existingProduct.slug, existingProduct.id);
  return {
    status: "success",
    message: "Painting marked inactive and hidden from the shop.",
  };
}
