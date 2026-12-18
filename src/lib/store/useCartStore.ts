"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartStoredItem } from "@/types/cart";

const MAX_QUANTITY = 99;
const MAX_ITEMS = 50;
export const CART_STORAGE_KEY = "crimson-canvas-cart";

let pendingVerifiedCartOwner: string | null | undefined = undefined;

interface CartStoreState {
  items: CartStoredItem[];
  couponCode: string;
  ownerId: string | null;
  hasHydrated: boolean;
  ownerSynced: boolean;
  addItem: (productId: string, maxStock?: number) => void;
  setQuantity: (productId: string, quantity: number, maxStock?: number) => void;
  removeItem: (productId: string) => void;
  setCouponCode: (code: string) => void;
  clearCart: () => void;
  clearForLogout: () => void;
  syncOwner: (verifiedUserId: string | null) => void;
  markHydrated: () => void;
}

function resolveCartOwnership(
  current: Pick<CartStoreState, "items" | "couponCode" | "ownerId">,
  verifiedUserId: string | null
): Pick<CartStoreState, "items" | "couponCode" | "ownerId"> {
  if (verifiedUserId === null) {
    if (current.ownerId !== null) {
      return { items: [], couponCode: "", ownerId: null };
    }
    return {
      items: current.items,
      couponCode: current.couponCode,
      ownerId: null,
    };
  }

  if (current.ownerId === null || current.ownerId === verifiedUserId) {
    return {
      items: current.items,
      couponCode: current.couponCode,
      ownerId: verifiedUserId,
    };
  }

  // Different user signed in: clear previous user's items and coupon first.
  return { items: [], couponCode: "", ownerId: verifiedUserId };
}

/**
 * Persistent client cart store keeping product IDs, quantities, coupon code, and ownerId.
 */
export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: "",
      ownerId: null,
      hasHydrated: false,
      ownerSynced: false,

      addItem: (productId, maxStock) => {
        if (maxStock !== undefined && maxStock <= 0) {
          return;
        }
        const cap =
          maxStock !== undefined ? Math.min(MAX_QUANTITY, maxStock) : MAX_QUANTITY;

        set((state) => {
          const existing = state.items.find(
            (item) => item.productId === productId
          );

          if (existing) {
            const nextQty = Math.min(cap, existing.quantity + 1);
            if (nextQty === existing.quantity) {
              return state;
            }
            return {
              items: state.items.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: nextQty }
                  : item
              ),
            };
          }

          if (state.items.length >= MAX_ITEMS) {
            return state;
          }

          return {
            items: [...state.items, { productId, quantity: Math.min(cap, 1) }],
          };
        });
      },

      setQuantity: (productId, quantity, maxStock) => {
        const whole = Math.floor(quantity);
        if (!Number.isFinite(whole) || whole < 1) {
          set((state) => ({
            items: state.items.filter((item) => item.productId !== productId),
          }));
          return;
        }

        const cap =
          maxStock !== undefined ? Math.min(MAX_QUANTITY, maxStock) : MAX_QUANTITY;
        const clamped = Math.max(1, Math.min(cap, whole));

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId ? { ...item, quantity: clamped } : item
          ),
        }));
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        }));
      },

      setCouponCode: (code) => {
        set({ couponCode: code.trim().toUpperCase().slice(0, 32) });
      },

      clearCart: () => {
        set({ items: [], couponCode: "" });
      },

      clearForLogout: () => {
        pendingVerifiedCartOwner = null;
        set({
          items: [],
          couponCode: "",
          ownerId: null,
          ownerSynced: true,
        });
        useCartStore.persist.clearStorage();
      },

      syncOwner: (verifiedUserId) => {
        pendingVerifiedCartOwner = verifiedUserId;
        const state = get();
        if (!state.hasHydrated) {
          return;
        }

        const next = resolveCartOwnership(state, verifiedUserId);
        const ownerChangedToGuestAfterAuth =
          verifiedUserId === null && state.ownerId !== null;

        set({
          ...next,
          ownerSynced: true,
        });

        if (ownerChangedToGuestAfterAuth) {
          useCartStore.persist.clearStorage();
        }
      },

      markHydrated: () => {
        const state = get();
        if (pendingVerifiedCartOwner !== undefined) {
          const verifiedUserId = pendingVerifiedCartOwner;
          const next = resolveCartOwnership(state, verifiedUserId);
          const shouldClearStorage =
            verifiedUserId === null && state.ownerId !== null;

          set({
            ...next,
            hasHydrated: true,
            ownerSynced: true,
          });

          if (shouldClearStorage) {
            useCartStore.persist.clearStorage();
          }
          return;
        }

        set({ hasHydrated: true });
      },
    }),
    {
      name: CART_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        ownerId: state.ownerId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.markHydrated();
      },
    }
  )
);
