import Link from "next/link";
import { AlertCircle, ImageOff } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { ShopFilters } from "@/components/shop/ShopFilters";
import { getButtonClasses } from "@/components/ui/Button";
import { getShopCatalogData } from "@/lib/products";
import type { RawSearchParams } from "@/types/shop";

interface ShopCatalogProps {
  searchParams: Promise<RawSearchParams>;
}

/**
 * Dynamic server catalog fetching active products and handling error/empty/grid states.
 */
export async function ShopCatalog({ searchParams }: ShopCatalogProps) {
  const resolvedParams = await searchParams;
  const { products, categories, query, hasError } =
    await getShopCatalogData(resolvedParams);

  if (hasError) {
    return (
      <div
        role="alert"
        className="border-l-4 border-brand bg-paper p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
          />
          <div>
            <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-ink">
              Unable to Load Paintings
            </h2>
            <p className="mt-1 text-sm text-ink/75">
              We could not reach the gallery catalog right now. Please refresh
              the page or try again shortly.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const hasFilters =
    Boolean(query.q) || query.category !== "all" || query.sort !== "newest";

  return (
    <div className="space-y-8">
      <ShopFilters
        initialQuery={query.q}
        initialCategory={query.category}
        initialSort={query.sort}
        categories={categories}
      />

      {products.length === 0 ? (
        <div className="border border-ink/10 bg-paper px-6 py-12 text-center">
          <ImageOff
            aria-hidden="true"
            className="mx-auto h-10 w-10 text-ink/40"
          />
          <h2 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
            No Paintings Found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75">
            {hasFilters
              ? "No active paintings match your current search or category filter."
              : "No active paintings are currently listed in the gallery."}
          </p>
          {hasFilters ? (
            <div className="mt-6">
              <Link href="/shop" className={getButtonClasses({ variant: "solid" })}>
                Reset Filters
              </Link>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <p className="text-xs font-medium uppercase tracking-widest text-ink/65">
            Showing {products.length}{" "}
            {products.length === 1 ? "painting" : "paintings"}
          </p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Loading skeleton displayed while the Suspense-wrapped catalog fetches from Supabase.
 */
export function ShopCatalogSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading shop paintings">
      <div className="h-24 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((slot) => (
          <div
            key={slot}
            className="border border-ink/10 bg-paper motion-safe:animate-pulse"
          >
            <div className="aspect-[4/5] w-full bg-ink/10" />
            <div className="space-y-2 p-5">
              <div className="h-3 w-20 bg-ink/10" />
              <div className="h-6 w-2/3 bg-ink/10" />
              <div className="h-5 w-24 bg-ink/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
