"use client";

import { Heart, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCartStore } from "@/lib/store/useCartStore";
import { useWishlistStore } from "@/lib/store/useWishlistStore";

interface ProductActionsProps {
  productId: string;
  productTitle: string;
  stock: number;
  compact?: boolean;
}

/**
 * Interactive Add-to-Cart and Wishlist toggle controls synced with persisted Zustand stores.
 */
export function ProductActions({
  productId,
  productTitle,
  stock,
  compact = false,
}: ProductActionsProps) {
  const cartItems = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state.hasHydrated);
  const cartOwnerSynced = useCartStore((state) => state.ownerSynced);
  const addItem = useCartStore((state) => state.addItem);

  const wishlistIds = useWishlistStore((state) => state.productIds);
  const wishlistHydrated = useWishlistStore((state) => state.hasHydrated);
  const wishlistOwnerSynced = useWishlistStore((state) => state.ownerSynced);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);

  const inCartQty =
    cartHydrated && cartOwnerSynced
      ? (cartItems.find((item) => item.productId === productId)?.quantity ?? 0)
      : 0;
  const isWishlisted =
    wishlistHydrated && wishlistOwnerSynced && wishlistIds.includes(productId);

  const isOutOfStock = stock <= 0;
  const maxAllowedQty = Math.min(stock, 10);
  const isAtStockCap = !isOutOfStock && inCartQty >= maxAllowedQty;

  let cartLabel = "Add to Cart";
  if (isOutOfStock) {
    cartLabel = "Sold Out";
  } else if (isAtStockCap) {
    cartLabel = `Max (${inCartQty})`;
  } else if (inCartQty > 0) {
    cartLabel = `Add More (${inCartQty})`;
  }

  return (
    <div
      className={
        compact
          ? "flex items-center gap-2 border-t border-ink/10 px-5 py-3"
          : "flex flex-wrap items-center gap-3 pt-2"
      }
    >
      <Button
        type="button"
        variant="solid"
        size={compact ? "sm" : "md"}
        disabled={isOutOfStock || isAtStockCap}
        onClick={() => addItem(productId, stock)}
        aria-label={
          isOutOfStock
            ? `${productTitle} is sold out`
            : `Add ${productTitle} to cart`
        }
        className={`gap-2 ${compact ? "flex-1" : ""}`.trim()}
      >
        <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{cartLabel}</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size={compact ? "sm" : "md"}
        aria-pressed={isWishlisted}
        aria-label={
          isWishlisted
            ? `Remove ${productTitle} from wishlist`
            : `Save ${productTitle} to wishlist`
        }
        title={isWishlisted ? "Saved in wishlist" : "Save to wishlist"}
        onClick={() => toggleWishlist(productId)}
        className={`gap-2 ${
          isWishlisted ? "border-brand text-brand" : ""
        }`.trim()}
      >
        <Heart
          className={`h-4 w-4 shrink-0 ${isWishlisted ? "fill-brand text-brand" : ""}`}
          aria-hidden="true"
        />
        {compact ? null : <span>{isWishlisted ? "Saved" : "Wishlist"}</span>}
      </Button>
    </div>
  );
}
