import type {
  RawSearchParams,
  ShopQueryParams,
  ShopSortOption,
} from "@/types/shop";

export const MAX_SEARCH_LENGTH = 80;

export const SHOP_SORT_OPTIONS: ReadonlyArray<{
  value: ShopSortOption;
  label: string;
}> = [
  { value: "newest", label: "Newest First" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

/**
 * Escapes Postgres LIKE/ILIKE wildcard characters (%, _, and \).
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Validates and normalizes /shop URL search parameters.
 */
export function parseShopQuery(
  rawSearchParams: RawSearchParams,
  validCategories: readonly string[]
): ShopQueryParams {
  const rawQ = firstParam(rawSearchParams.q).trim().slice(0, MAX_SEARCH_LENGTH);
  const rawCategory = firstParam(rawSearchParams.category).trim();
  const rawSort = firstParam(rawSearchParams.sort).trim();

  const matchedCategory = validCategories.find(
    (item) => item.toLowerCase() === rawCategory.toLowerCase()
  );

  const sort: ShopSortOption =
    rawSort === "price-asc" || rawSort === "price-desc" || rawSort === "newest"
      ? rawSort
      : "newest";

  return {
    q: rawQ,
    category: matchedCategory ?? "all",
    sort,
  };
}

/**
 * Builds a clean /shop URL omitting default values.
 */
export function buildShopUrl(params: Partial<ShopQueryParams>): string {
  const search = new URLSearchParams();
  const q = (params.q ?? "").trim().slice(0, MAX_SEARCH_LENGTH);
  const category = (params.category ?? "all").trim();
  const sort = params.sort ?? "newest";

  if (q) {
    search.set("q", q);
  }
  if (category && category !== "all") {
    search.set("category", category);
  }
  if (sort !== "newest") {
    search.set("sort", sort);
  }

  const qs = search.toString();
  return qs ? `/shop?${qs}` : "/shop";
}
