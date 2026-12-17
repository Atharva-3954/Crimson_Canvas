import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { escapeLikePattern, parseShopQuery } from "@/lib/shop";
import type { ProductRow } from "@/types/database";
import type {
  ProductDetailResult,
  RawSearchParams,
  ShopCatalogResult,
  ShopProductCardItem,
} from "@/types/shop";

/**
 * Fetches all active product categories and filtered/sorted active paintings using the publishable key.
 */
export async function getShopCatalogData(
  rawSearchParams: RawSearchParams
): Promise<ShopCatalogResult> {
  const fallbackQuery = parseShopQuery(rawSearchParams, []);

  try {
    const supabase = await createClient();

    // Build category list from all active products, independent of current filters.
    const { data: categoryRows, error: categoryError } = await supabase
      .from("products")
      .select("category")
      .eq("is_active", true);

    if (categoryError) {
      return {
        products: [],
        categories: [],
        query: fallbackQuery,
        hasError: true,
      };
    }

    const categories = Array.from(
      new Set(
        (categoryRows ?? [])
          .map((row: { category: string }) => row.category.trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));

    const query = parseShopQuery(rawSearchParams, categories);

    let productQuery = supabase
      .from("products")
      .select(
        "id, slug, title, category, price_paise, stock, image_path, created_at"
      )
      .eq("is_active", true);

    if (query.q) {
      productQuery = productQuery.ilike(
        "title",
        `%${escapeLikePattern(query.q)}%`
      );
    }

    if (query.category !== "all") {
      productQuery = productQuery.eq("category", query.category);
    }

    if (query.sort === "price-asc") {
      productQuery = productQuery.order("price_paise", { ascending: true });
    } else if (query.sort === "price-desc") {
      productQuery = productQuery.order("price_paise", { ascending: false });
    } else {
      productQuery = productQuery.order("created_at", { ascending: false });
    }

    const { data: productRows, error: productError } = await productQuery;

    if (productError) {
      return {
        products: [],
        categories,
        query,
        hasError: true,
      };
    }

    return {
      products: (productRows ?? []) as ShopProductCardItem[],
      categories,
      query,
      hasError: false,
    };
  } catch {
    return {
      products: [],
      categories: [],
      query: fallbackQuery,
      hasError: true,
    };
  }
}

/**
 * Fetches a single active product by slug; React.cache deduplicates per-request between metadata and page.
 */
export const getActiveProductBySlug = cache(
  async (slug: string): Promise<ProductDetailResult> => {
    const cleanSlug = slug.trim();
    if (!cleanSlug) {
      return { product: null, hasError: false };
    }

    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, slug, title, description, category, price_paise, medium, dimensions, stock, image_path, is_active, created_at, updated_at"
        )
        .eq("slug", cleanSlug)
        .eq("is_active", true)
        .maybeSingle();

      if (error) {
        return { product: null, hasError: true };
      }

      return {
        product: (data as ProductRow | null) ?? null,
        hasError: false,
      };
    } catch {
      return { product: null, hasError: true };
    }
  }
);
