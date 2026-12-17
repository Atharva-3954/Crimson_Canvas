"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartStoredItem } from "@/types/cart";

const MAX_QUANTITY = 99;
const MAX_ITEMS = 50;

interface CartStoreState {
  items: CartStoredItem[];
  couponCode: string;
  hasHydrated: boolean;
  addItem: (productId: string, maxStock?: number) => void;
  setQuantity: (productId: string, quantity: number, maxStock?: number) => void;
  removeItem: (productId: string) => void;
  setCouponCode: (code: string) => void;
  clearCart: () => void;
  setHasHydrated: (hydrated: boolean) => void;
}

/**
 * Persistent client cart store keeping only product IDs, quantities, and optional coupon code.
 */
export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: "",
      hasHydrated: false,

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

      setHasHydrated: (hydrated) => {
        set({ hasHydrated: hydrated });
      },
    }),
    {
      name: "crimson-canvas-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
