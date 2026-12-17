"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_WISHLIST = 50;

interface WishlistStoreState {
  productIds: string[];
  hasHydrated: boolean;
  toggleItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearWishlist: () => void;
  setHasHydrated: (hydrated: boolean) => void;
}

/**
 * Persistent client wishlist store keeping only saved product IDs.
 */
export const useWishlistStore = create<WishlistStoreState>()(
  persist(
    (set) => ({
      productIds: [],
      hasHydrated: false,

      toggleItem: (productId) => {
        set((state) => {
          const exists = state.productIds.includes(productId);
          if (exists) {
            return {
              productIds: state.productIds.filter((id) => id !== productId),
            };
          }
          if (state.productIds.length >= MAX_WISHLIST) {
            return state;
          }
          return { productIds: [...state.productIds, productId] };
        });
      },

      removeItem: (productId) => {
        set((state) => ({
          productIds: state.productIds.filter((id) => id !== productId),
        }));
      },

      clearWishlist: () => {
        set({ productIds: [] });
      },

      setHasHydrated: (hydrated) => {
        set({ hasHydrated: hydrated });
      },
    }),
    {
      name: "crimson-canvas-wishlist",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        productIds: state.productIds,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
