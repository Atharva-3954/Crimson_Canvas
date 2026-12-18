"use client";

import { useActionState, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Lock, Upload } from "lucide-react";
import { Button, getButtonClasses } from "@/components/ui/Button";
import {
  ALLOWED_PRODUCT_IMAGE_MIME_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_MAX_MB_LABEL,
  formatPaiseToInputString,
  slugifyTitle,
} from "@/lib/admin-validation";
import type { AdminProductActionState } from "@/types/admin";
import type { ProductRow } from "@/types/database";

interface AdminProductFormProps {
  mode: "create" | "edit";
  initialProduct?: ProductRow;
  action: (
    prevState: AdminProductActionState,
    formData: FormData
  ) => Promise<AdminProductActionState>;
}

const INITIAL_FORM_STATE: AdminProductActionState = {
  status: "idle",
};

const CATEGORY_SUGGESTIONS = [
  "Abstract",
  "Landscape",
  "Portrait",
  "Wildlife",
  "Figurative",
  "Botanical",
  "Seascape",
];

/**
 * Add/edit painting form with per-field validation, image preview, and locked slug on edit.
 */
export function AdminProductForm({
  mode,
  initialProduct,
  action,
}: AdminProductFormProps) {
  const [state, formAction, isPending] = useActionState(
    action,
    INITIAL_FORM_STATE
  );

  const [titleValue, setTitleValue] = useState(initialProduct?.title ?? "");
  const [descriptionValue, setDescriptionValue] = useState(
    initialProduct?.description ?? ""
  );
  const [categoryValue, setCategoryValue] = useState(
    initialProduct?.category ?? ""
  );
  const [priceValue, setPriceValue] = useState(
    initialProduct ? formatPaiseToInputString(initialProduct.price_paise) : ""
  );
  const [stockValue, setStockValue] = useState(
    initialProduct ? String(initialProduct.stock) : "1"
  );
  const [isActiveValue, setIsActiveValue] = useState(
    initialProduct ? initialProduct.is_active : true
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [clientImageError, setClientImageError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (!file) {
      setPreviewUrl(null);
      setClientImageError(null);
      return;
    }

    if (
      !ALLOWED_PRODUCT_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_PRODUCT_IMAGE_MIME_TYPES)[number]
      )
    ) {
      event.target.value = "";
      setClientImageError("Only JPG, PNG, or WebP images are allowed.");
      setPreviewUrl(null);
      return;
    }

    if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
      event.target.value = "";
      setClientImageError(
        `Selected file exceeds ${PRODUCT_IMAGE_MAX_MB_LABEL}. Please pick a smaller image.`
      );
      setPreviewUrl(null);
      return;
    }

    setClientImageError(null);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const slugDisplay =
    mode === "edit" && initialProduct
      ? initialProduct.slug
      : slugifyTitle(titleValue);

  const imageError = clientImageError ?? state.fieldErrors?.image;
  const activePreview = previewUrl ?? initialProduct?.image_path ?? null;

  return (
    <form action={formAction} noValidate className="space-y-6">
      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-l-4 border-brand bg-paper p-4 text-sm text-ink"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="font-medium">{state.message}</p>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Title */}
        <div>
          <label
            htmlFor="product-title"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Title <span className="text-brand">*</span>
          </label>
          <input
            id="product-title"
            name="title"
            type="text"
            required
            maxLength={120}
            value={titleValue}
            onChange={(event) => setTitleValue(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.title)}
            aria-describedby={
              state.fieldErrors?.title ? "title-error" : undefined
            }
            placeholder="e.g. Crimson Horizon"
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
          />
          {state.fieldErrors?.title ? (
            <p id="title-error" className="mt-1 text-xs font-medium text-brand">
              {state.fieldErrors.title}
            </p>
          ) : null}
        </div>

        {/* Slug (auto-generated on create; locked on edit) */}
        <div>
          <label
            htmlFor="product-slug"
            className="flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            <span>URL Slug</span>
            {mode === "edit" ? (
              <Lock className="h-3.5 w-3.5 text-ink/55" aria-hidden="true" />
            ) : null}
          </label>
          <input
            id="product-slug"
            type="text"
            readOnly
            value={slugDisplay}
            aria-describedby="slug-hint"
            className="mt-1.5 w-full cursor-not-allowed border border-ink/15 bg-paper px-3.5 py-2.5 text-sm text-ink/70 focus:outline-none"
          />
          <p id="slug-hint" className="mt-1 text-xs text-ink/60">
            {mode === "edit"
              ? "Locked on existing paintings so shop links and order history stay intact."
              : "Auto-generated cleanly on save (unique suffix added if needed)."}
          </p>
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor="product-category"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Category <span className="text-brand">*</span>
          </label>
          <input
            id="product-category"
            name="category"
            type="text"
            required
            maxLength={60}
            list="painting-category-suggestions"
            value={categoryValue}
            onChange={(event) => setCategoryValue(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.category)}
            aria-describedby={
              state.fieldErrors?.category ? "category-error" : undefined
            }
            placeholder="e.g. Abstract"
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
          />
          <datalist id="painting-category-suggestions">
            {CATEGORY_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {state.fieldErrors?.category ? (
            <p
              id="category-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {state.fieldErrors.category}
            </p>
          ) : null}
        </div>

        {/* Price & Stock side-by-side */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="product-price"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Price (₹) <span className="text-brand">*</span>
            </label>
            <input
              id="product-price"
              name="priceInr"
              type="text"
              inputMode="decimal"
              required
              value={priceValue}
              onChange={(event) => setPriceValue(event.target.value)}
              aria-invalid={Boolean(state.fieldErrors?.priceInr)}
              aria-describedby={
                state.fieldErrors?.priceInr ? "price-error" : undefined
              }
              placeholder="e.g. 4500"
              className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
            />
            {state.fieldErrors?.priceInr ? (
              <p
                id="price-error"
                className="mt-1 text-xs font-medium text-brand"
              >
                {state.fieldErrors.priceInr}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="product-stock"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Stock <span className="text-brand">*</span>
            </label>
            <input
              id="product-stock"
              name="stock"
              type="number"
              min={0}
              max={10000}
              step={1}
              inputMode="numeric"
              required
              value={stockValue}
              onChange={(event) => setStockValue(event.target.value)}
              aria-invalid={Boolean(state.fieldErrors?.stock)}
              aria-describedby={
                state.fieldErrors?.stock ? "stock-error" : undefined
              }
              className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
            {state.fieldErrors?.stock ? (
              <p
                id="stock-error"
                className="mt-1 text-xs font-medium text-brand"
              >
                {state.fieldErrors.stock}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="product-description"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Description <span className="text-brand">*</span>
        </label>
        <textarea
          id="product-description"
          name="description"
          required
          rows={4}
          maxLength={2000}
          value={descriptionValue}
          onChange={(event) => setDescriptionValue(event.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.description)}
          aria-describedby={
            state.fieldErrors?.description ? "description-error" : undefined
          }
          placeholder="Describe the artwork mood, palette, and composition..."
          className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
        />
        {state.fieldErrors?.description ? (
          <p
            id="description-error"
            className="mt-1 text-xs font-medium text-brand"
          >
            {state.fieldErrors.description}
          </p>
        ) : null}
      </div>

      {/* Image upload + Preview */}
      <div className="border border-ink/10 bg-paper p-4 sm:p-5">
        <label
          htmlFor="product-image"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Painting Image{" "}
          {mode === "create" ? <span className="text-brand">*</span> : null}
        </label>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
          {activePreview ? (
            <div className="relative h-28 w-28 shrink-0 overflow-hidden border border-ink/15 bg-white">
              <Image
                src={activePreview}
                alt={titleValue || "Painting preview"}
                fill
                unoptimized={Boolean(previewUrl)}
                sizes="112px"
                className="object-cover"
              />
            </div>
          ) : null}

          <div className="flex-1">
            <label
              htmlFor="product-image"
              className="inline-flex cursor-pointer items-center gap-2 border border-ink/25 bg-white px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>
                {mode === "edit" ? "Replace Image (Optional)" : "Choose Image"}
              </span>
            </label>
            <input
              id="product-image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              aria-invalid={Boolean(imageError)}
              aria-describedby={imageError ? "image-error" : "image-hint"}
              className="sr-only"
            />
            <p id="image-hint" className="mt-2 text-xs text-ink/65">
              JPG, PNG, or WebP under {PRODUCT_IMAGE_MAX_MB_LABEL}.
              {mode === "edit"
                ? " Leaving this empty keeps the existing painting image."
                : ""}
            </p>
            {imageError ? (
              <p
                id="image-error"
                className="mt-1.5 text-xs font-medium text-brand"
              >
                {imageError}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Active toggle */}
      <div className="flex items-start gap-3 border border-ink/10 bg-paper p-4">
        <input
          id="product-active"
          name="isActive"
          type="checkbox"
          checked={isActiveValue}
          onChange={(event) => setIsActiveValue(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-brand"
        />
        <div>
          <label
            htmlFor="product-active"
            className="cursor-pointer font-heading text-sm font-semibold uppercase tracking-wider text-ink"
          >
            Visible in Public Shop
          </label>
          <p className="mt-0.5 text-xs text-ink/65">
            Uncheck to hide this painting from visitors without losing past
            order records.
          </p>
        </div>
      </div>

      {/* Submit & Cancel */}
      <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending
            ? mode === "create"
              ? "Uploading & Saving..."
              : "Saving Changes..."
            : mode === "create"
              ? "Save Painting"
              : "Save Changes"}
        </Button>

        <Link
          href="/admin/products"
          className={getButtonClasses({ variant: "outline" })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
