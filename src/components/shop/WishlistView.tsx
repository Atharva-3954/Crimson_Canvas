"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Heart, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import { ListSyncNotice } from "@/components/shop/ListSyncNotice";
import { Button, getButtonClasses } from "@/components/ui/Button";
import { formatPriceInr } from "@/lib/format";
import { useCartStore } from "@/lib/store/useCartStore";
import { useWishlistStore } from "@/lib/store/useWishlistStore";
import type { WishlistProductSummary, WishlistSummaryResponse } from "@/types/cart";

/**
 * Interactive wishlist view fetching live artwork details and supporting Move to Cart.
 */
export function WishlistView() {
  const productIds = useWishlistStore((state) => state.productIds);
  const hasHydrated = useWishlistStore((state) => state.hasHydrated);
  const ownerSynced = useWishlistStore((state) => state.ownerSynced);
  const storeReady = hasHydrated && ownerSynced;
  const removeFromWishlist = useWishlistStore((state) => state.removeItem);
  const addToCart = useCartStore((state) => state.addItem);

  const [summary, setSummary] = useState<WishlistSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const fetchWishlist = useCallback(async (ids: readonly string[]) => {
    abortRef.current?.abort();

    if (ids.length === 0) {
      requestIdRef.current += 1;
      setSummary({ items: [], unavailableIds: [] });
      setIsLoading(false);
      setHasError(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++requestIdRef.current;

    setIsLoading(true);
    setHasError(false);

    try {
      const response = await fetch("/api/wishlist/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: ids }),
        signal: controller.signal,
      });

      if (reqId !== requestIdRef.current) {
        return;
      }

      if (!response.ok) {
        setHasError(true);
        setIsLoading(false);
        return;
      }

      const data = (await response.json()) as WishlistSummaryResponse;
      if (reqId !== requestIdRef.current) {
        return;
      }

      setSummary(data);
      setIsLoading(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (reqId !== requestIdRef.current) {
        return;
      }
      setHasError(true);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!storeReady) {
      return;
    }

    const timer = setTimeout(() => {
      void fetchWishlist(productIds);
    }, 0);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [storeReady, productIds, fetchWishlist]);

  const handleMoveToCart = (item: WishlistProductSummary) => {
    if (item.stock <= 0) {
      return;
    }
    addToCart(item.id, item.stock);
    removeFromWishlist(item.id);
  };

  if (!storeReady || (isLoading && !summary && productIds.length > 0)) {
    return (
      <div
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy="true"
        aria-label="Loading wishlist"
      >
        {[1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (productIds.length === 0) {
    return (
      <div className="space-y-6">
        <ListSyncNotice scope="both" />
        <div className="border border-ink/10 bg-paper px-6 py-14 text-center">
          <Heart aria-hidden="true" className="mx-auto h-10 w-10 text-ink/40" />
          <h2 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
            Your Wishlist is Empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75">
            Tap the heart icon on any painting to save favourites for later.
          </p>
          <div className="mt-6">
            <Link href="/shop" className={getButtonClasses({ variant: "solid" })}>
              Browse Paintings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (hasError && !summary) {
    return (
      <div
        role="alert"
        className="border-l-4 border-brand bg-paper p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            />
            <div>
              <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-ink">
                Unable to Load Saved Items
              </h2>
              <p className="mt-1 text-sm text-ink/75">
                Your wishlist IDs are saved. Please try loading them again.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => void fetchWishlist(productIds)}
            className="gap-2 self-start sm:self-center"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const items = summary?.items ?? [];
  const unavailableIds = summary?.unavailableIds ?? [];

  return (
    <div className="space-y-6">
      <ListSyncNotice scope="both" />
      {unavailableIds.length > 0 ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-brand bg-paper p-4 text-sm text-ink/85"
        >
          <p>
            {unavailableIds.length}{" "}
            {unavailableIds.length === 1
              ? "saved painting is no longer available."
              : "saved paintings are no longer available."}
          </p>
          <button
            type="button"
            onClick={() => {
              for (const id of unavailableIds) {
                removeFromWishlist(id);
              }
            }}
            className="cursor-pointer font-heading text-xs font-semibold uppercase tracking-wider text-brand hover:text-ink"
          >
            Remove Unavailable
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const isSoldOut = item.stock <= 0;

          return (
            <article
              key={item.id}
              className="flex min-w-0 flex-col justify-between border border-ink/10 bg-white"
            >
              <Link href={`/shop/${item.slug}`} className="block">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-paper">
                  <Image
                    src={item.imagePath}
                    alt={item.title}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 380px"
                    className="object-cover"
                  />
                  {isSoldOut ? (
                    <span className="absolute top-3 left-3 bg-ink px-3 py-1 font-heading text-xs font-medium uppercase tracking-widest text-white">
                      Sold Out
                    </span>
                  ) : null}
                </div>

                <div className="border-t border-ink/10 p-5">
                  <p className="font-heading text-xs uppercase tracking-widest text-brand-text">
                    {item.category}
                  </p>
                  <h2 className="mt-1 font-heading text-xl font-bold uppercase tracking-wide text-ink hover:text-brand">
                    {item.title}
                  </h2>
                  <p className="mt-2 font-heading text-lg font-semibold text-ink">
                    {formatPriceInr(item.pricePaise)}
                  </p>
                </div>
              </Link>

              <div className="flex items-center gap-2 border-t border-ink/10 px-5 py-3">
                <Button
                  type="button"
                  size="sm"
                  disabled={isSoldOut}
                  onClick={() => handleMoveToCart(item)}
                  className="flex-1 gap-2"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>{isSoldOut ? "Sold Out" : "Move to Cart"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remove ${item.title} from wishlist`}
                  onClick={() => removeFromWishlist(item.id)}
                  className="min-h-11 min-w-11 gap-1.5"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
