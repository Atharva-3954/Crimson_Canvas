"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  MAX_SEARCH_LENGTH,
  SHOP_SORT_OPTIONS,
  buildShopUrl,
} from "@/lib/shop";
import type { ShopSortOption } from "@/types/shop";

interface ShopFiltersProps {
  initialQuery: string;
  initialCategory: string;
  initialSort: ShopSortOption;
  categories: readonly string[];
}

/**
 * URL-synced shop search, category filter, and price sort bar.
 */
export function ShopFilters({
  initialQuery,
  initialCategory,
  initialSort,
  categories,
}: ShopFiltersProps) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);

  // Keep search input synchronized on browser Back/Forward navigation.
  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    setSearchText(initialQuery);
  }

  const hasActiveFilters =
    Boolean(initialQuery) ||
    initialCategory !== "all" ||
    initialSort !== "newest";

  const navigateWith = (next: {
    q?: string;
    category?: string;
    sort?: ShopSortOption;
  }) => {
    router.push(
      buildShopUrl({
        q: next.q ?? searchText,
        category: next.category ?? initialCategory,
        sort: next.sort ?? initialSort,
      })
    );
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigateWith({ q: searchText });
  };

  const handleCategoryChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    navigateWith({ category: event.target.value });
  };

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    navigateWith({ sort: event.target.value as ShopSortOption });
  };

  return (
    <div className="space-y-4 border border-ink/10 bg-paper p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label="Search paintings by title"
          className="min-w-0 lg:col-span-6"
        >
          <label
            htmlFor="shop-search"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Search by Title
          </label>
          <div className="mt-1.5 flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/45"
              />
              <input
                id="shop-search"
                name="q"
                type="search"
                maxLength={MAX_SEARCH_LENGTH}
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search paintings..."
                className="block w-full border border-ink/20 bg-white py-2.5 pr-3 pl-9 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
              />
            </div>
            <Button type="submit" size="sm">
              Search
            </Button>
          </div>
        </form>

        <div className="min-w-0 lg:col-span-3">
          <label
            htmlFor="shop-category"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Category
          </label>
          <select
            id="shop-category"
            name="category"
            value={initialCategory}
            onChange={handleCategoryChange}
            className="mt-1.5 block w-full border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 lg:col-span-3">
          <label
            htmlFor="shop-sort"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Sort By
          </label>
          <select
            id="shop-sort"
            name="sort"
            value={initialSort}
            onChange={handleSortChange}
            className="mt-1.5 block w-full border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          >
            {SHOP_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3 text-xs text-ink/75">
          <p>
            Active filters:
            {initialQuery ? ` Title "${initialQuery}"` : ""}
            {initialCategory !== "all" ? ` · Category: ${initialCategory}` : ""}
            {initialSort !== "newest" ? ` · Sort: ${initialSort}` : ""}
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 font-heading font-medium uppercase tracking-wider text-brand hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Filters
          </Link>
        </div>
      ) : null}
    </div>
  );
}
