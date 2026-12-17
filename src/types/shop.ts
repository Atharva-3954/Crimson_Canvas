import type { ProductRow } from "@/types/database";

export type ShopSortOption = "newest" | "price-asc" | "price-desc";

export type ShopProductCardItem = Pick<
  ProductRow,
  | "id"
  | "slug"
  | "title"
  | "category"
  | "price_paise"
  | "stock"
  | "image_path"
  | "created_at"
>;

export interface ShopQueryParams {
  q: string;
  category: string;
  sort: ShopSortOption;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface ShopCatalogResult {
  products: readonly ShopProductCardItem[];
  categories: readonly string[];
  query: ShopQueryParams;
  hasError: boolean;
}

export interface ProductDetailResult {
  product: ProductRow | null;
  hasError: boolean;
}
