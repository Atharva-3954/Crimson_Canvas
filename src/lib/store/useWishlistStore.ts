"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_WISHLIST = 50;
export const WISHLIST_STORAGE_KEY = "crimson-canvas-wishlist";

let pendingVerifiedWishlistOwner: string | null | undefined = undefined;

interface WishlistStoreState {
  productIds: string[];
  ownerId: string | null;
  hasHydrated: boolean;
  ownerSynced: boolean;
  toggleItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearWishlist: () => void;
  clearForLogout: () => void;
  syncOwner: (verifiedUserId: string | null) => void;
  markHydrated: () => void;
}

function resolveWishlistOwnership(
  current: Pick<WishlistStoreState, "productIds" | "ownerId">,
  verifiedUserId: string | null
): Pick<WishlistStoreState, "productIds" | "ownerId"> {
  if (verifiedUserId === null) {
    if (current.ownerId !== null) {
      return { productIds: [], ownerId: null };
    }
    return { productIds: current.productIds, ownerId: null };
  }

  if (current.ownerId === null || current.ownerId === verifiedUserId) {
    return { productIds: current.productIds, ownerId: verifiedUserId };
  }

  // Different user signed in: clear previous user's wishlist first.
  return { productIds: [], ownerId: verifiedUserId };
}

/**
 * Persistent client wishlist store keeping saved product IDs and ownerId.
 */
export const useWishlistStore = create<WishlistStoreState>()(
  persist(
    (set, get) => ({
      productIds: [],
      ownerId: null,
      hasHydrated: false,
      ownerSynced: false,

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

      clearForLogout: () => {
        pendingVerifiedWishlistOwner = null;
        set({
          productIds: [],
          ownerId: null,
          ownerSynced: true,
        });
        useWishlistStore.persist.clearStorage();
      },

      syncOwner: (verifiedUserId) => {
        pendingVerifiedWishlistOwner = verifiedUserId;
        const state = get();
        if (!state.hasHydrated) {
          return;
        }

        const next = resolveWishlistOwnership(state, verifiedUserId);
        const ownerChangedToGuestAfterAuth =
          verifiedUserId === null && state.ownerId !== null;

        set({
          ...next,
          ownerSynced: true,
        });

        if (ownerChangedToGuestAfterAuth) {
          useWishlistStore.persist.clearStorage();
        }
      },

      markHydrated: () => {
        const state = get();
        if (pendingVerifiedWishlistOwner !== undefined) {
          const verifiedUserId = pendingVerifiedWishlistOwner;
          const next = resolveWishlistOwnership(state, verifiedUserId);
          const shouldClearStorage =
            verifiedUserId === null && state.ownerId !== null;

          set({
            ...next,
            hasHydrated: true,
            ownerSynced: true,
          });

          if (shouldClearStorage) {
            useWishlistStore.persist.clearStorage();
          }
          return;
        }

        set({ hasHydrated: true });
      },
    }),
    {
      name: WISHLIST_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        productIds: state.productIds,
        ownerId: state.ownerId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.markHydrated();
      },
    }
  )
);
