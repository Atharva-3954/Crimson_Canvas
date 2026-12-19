"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useCartStore } from "@/lib/store/useCartStore";
import { useWishlistStore } from "@/lib/store/useWishlistStore";

interface ListSyncNoticeProps {
  scope: "cart" | "wishlist" | "both";
  className?: string;
}

/**
 * Displays a concise retry banner when saving or syncing persisted account lists fails.
 */
export function ListSyncNotice({ scope, className = "" }: ListSyncNoticeProps) {
  const cartError = useCartStore((state) => state.syncError);
  const cartSyncing = useCartStore((state) => state.isSyncing);
  const retryCart = useCartStore((state) => state.retrySync);

  const wishlistError = useWishlistStore((state) => state.syncError);
  const wishlistSyncing = useWishlistStore((state) => state.isSyncing);
  const retryWishlist = useWishlistStore((state) => state.retrySync);

  const showCart = (scope === "cart" || scope === "both") && Boolean(cartError);
  const showWishlist =
    (scope === "wishlist" || scope === "both") && Boolean(wishlistError);

  if (!showCart && !showWishlist) {
    return null;
  }

  const message =
    showCart && showWishlist
      ? "Could not save your cart and wishlist changes."
      : showCart
        ? cartError
        : wishlistError;

  const isRetrying = (showCart && cartSyncing) || (showWishlist && wishlistSyncing);

  const handleRetry = () => {
    if (showCart) {
      void retryCart();
    }
    if (showWishlist) {
      void retryWishlist();
    }
  };

  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 border-l-4 border-brand bg-paper px-4 py-3 text-sm text-ink ${className}`.trim()}
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-brand"
        />
        <p className="font-medium">{message}</p>
      </div>

      <button
        type="button"
        disabled={isRetrying}
        onClick={handleRetry}
        className="inline-flex cursor-pointer items-center gap-1.5 border border-brand px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isRetrying ? "Retrying..." : "Retry"}</span>
      </button>
    </div>
  );
}
