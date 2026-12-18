"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getButtonClasses } from "@/components/ui/Button";
import { deactivateProductAction } from "@/lib/admin-products-actions";
import { ADMIN_LOW_STOCK_THRESHOLD } from "@/lib/admin-validation";
import { formatPriceInr } from "@/lib/format";
import type { AdminProductsPageData } from "@/types/admin";

interface AdminProductsTableProps {
  data: AdminProductsPageData;
  savedBanner?: string;
}

function buildAdminProductsUrl(query: string, page: number): string {
  const params = new URLSearchParams();
  if (query.trim().length > 0) {
    params.set("q", query.trim());
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

/**
 * Searchable, paginated admin products table with inline deactivation confirmation.
 */
export function AdminProductsTable({
  data,
  savedBanner,
}: AdminProductsTableProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(data.query);
  const [syncedQuery, setSyncedQuery] = useState(data.query);
  if (data.query !== syncedQuery) {
    setSyncedQuery(data.query);
    setSearchInput(data.query);
  }
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(
    savedBanner === "created"
      ? { type: "success", text: "New painting added to the studio catalog." }
      : savedBanner === "updated"
        ? { type: "success", text: "Painting changes saved." }
        : null
  );
  const [isPending, startTransition] = useTransition();

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(buildAdminProductsUrl(searchInput, 1));
  };

  const handleClearSearch = () => {
    setSearchInput("");
    router.push("/admin/products");
  };

  const handleDeactivate = (productId: string) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await deactivateProductAction(productId);
      if (result.status === "success") {
        setConfirmingId(null);
        setFeedback({
          type: "success",
          text: result.message ?? "Painting marked inactive.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: result.message ?? "Could not mark this painting as inactive.",
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Feedback banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 border-l-4 p-4 ${
            feedback.type === "error"
              ? "border-brand bg-paper text-ink"
              : "border-emerald-600 bg-emerald-50 text-emerald-950"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "error" ? (
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            )}
            <p className="text-sm font-medium">{feedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notice"
            className="cursor-pointer p-1 text-ink/60 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Search + Add toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex w-full max-w-md items-stretch gap-2"
          role="search"
          aria-label="Search paintings"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/45"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, category, or slug..."
              maxLength={80}
              aria-label="Search paintings by title, category, or slug"
              className="w-full border border-ink/20 bg-white py-2.5 pr-3 pl-9 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className={getButtonClasses({ variant: "outline", size: "sm" })}
          >
            Search
          </button>
          {data.query ? (
            <button
              type="button"
              onClick={handleClearSearch}
              className="cursor-pointer border border-ink/20 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink/75 transition-colors hover:border-brand hover:text-brand"
            >
              Reset
            </button>
          ) : null}
        </form>

        <Link
          href="/admin/products/new"
          className={`${getButtonClasses({ variant: "solid", size: "sm" })} gap-2 self-start sm:self-auto`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Painting</span>
        </Link>
      </div>

      {/* Results count */}
      <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">
        {data.totalCount === 0
          ? "No paintings found"
          : `Showing ${data.items.length} of ${data.totalCount} painting${data.totalCount === 1 ? "" : "s"}`}
        {data.query ? ` for "${data.query}"` : ""}
      </p>

      {/* Products Table */}
      {data.items.length === 0 ? (
        <div className="border border-ink/10 bg-paper p-8 text-center">
          <p className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
            No matching paintings
          </p>
          <p className="mt-2 text-sm text-ink/70">
            {data.query
              ? "Try a different search term or reset the filter."
              : "Add your first painting to display it in the catalog."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-ink/10 bg-white">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-ink/10 bg-paper font-heading text-xs font-semibold uppercase tracking-wider text-ink/70">
                <th className="px-4 py-3">Painting</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 text-sm">
              {data.items.map((product) => {
                const isConfirming = confirmingId === product.id;
                const isLowStock =
                  product.is_active &&
                  product.stock <= ADMIN_LOW_STOCK_THRESHOLD;

                return (
                  <tr key={product.id} className="align-middle hover:bg-paper/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden border border-ink/10 bg-paper">
                          <Image
                            src={product.image_path}
                            alt={product.title}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-heading text-base font-bold text-ink">
                            {product.title}
                          </p>
                          <p className="truncate text-xs text-ink/55">
                            /{product.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-ink/80">{product.category}</td>

                    <td className="px-4 py-3 font-semibold text-ink">
                      {formatPriceInr(product.price_paise)}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold ${
                          product.stock === 0
                            ? "bg-brand/10 text-brand"
                            : isLowStock
                              ? "bg-amber-100 text-amber-900"
                              : "bg-paper text-ink/80"
                        }`}
                      >
                        {product.stock}
                        {isLowStock ? " · Low" : ""}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-wider ${
                          product.is_active
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-ink/10 text-ink/65"
                        }`}
                      >
                        {product.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex flex-col items-end gap-2 bg-paper p-2.5 text-left">
                          <p className="text-xs font-medium text-ink">
                            Mark inactive? Orders stay intact.
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDeactivate(product.id)}
                              className="cursor-pointer bg-brand px-2.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isPending ? "Saving..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => setConfirmingId(null)}
                              className="cursor-pointer border border-ink/20 bg-white px-2.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-ink/80 hover:border-ink disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="inline-flex items-center gap-1 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>

                          {product.is_active ? (
                            <button
                              type="button"
                              onClick={() => setConfirmingId(product.id)}
                              className="inline-flex cursor-pointer items-center gap-1 border border-brand/30 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Delete</span>
                            </button>
                          ) : null}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {data.totalPages > 1 ? (
        <nav
          aria-label="Products pagination"
          className="flex items-center justify-between border-t border-ink/10 pt-4"
        >
          <p className="text-xs font-medium text-ink/70">
            Page {data.page} of {data.totalPages}
          </p>

          <div className="flex items-center gap-2">
            {data.page > 1 ? (
              <Link
                href={buildAdminProductsUrl(data.query, data.page - 1)}
                className="inline-flex items-center gap-1 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 border border-ink/10 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/35">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </span>
            )}

            {data.page < data.totalPages ? (
              <Link
                href={buildAdminProductsUrl(data.query, data.page + 1)}
                className="inline-flex items-center gap-1 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 border border-ink/10 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/35">
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
