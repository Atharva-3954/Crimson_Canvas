"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartStoredItem } from "@/types/cart";

const MAX_QUANTITY = 10;
const MAX_ITEMS = 50;
const CART_SAVE_DEBOUNCE_MS = 400;
const LIST_REQUEST_TIMEOUT_MS = 8_000;

export const CART_STORAGE_KEY = "crimson-canvas-cart";

type CartSyncKind = "load" | "merge" | "sync" | null;

let pendingVerifiedCartOwner: string | null | undefined = undefined;
let lastSyncedCartOwnerId: string | null = null;
let cartMutationSeq = 0;
let cartDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingCartSyncKind: CartSyncKind = null;
let dirtyProductId: string | null = null;
let multipleProductsDirty = false;

interface CartStoreState {
  items: CartStoredItem[];
  couponCode: string;
  ownerId: string | null;
  hasHydrated: boolean;
  ownerSynced: boolean;
  isSyncing: boolean;
  syncError: string | null;
  addItem: (productId: string, maxStock?: number) => void;
  setQuantity: (productId: string, quantity: number, maxStock?: number) => void;
  removeItem: (productId: string) => void;
  setCouponCode: (code: string) => void;
  clearCart: () => void;
  clearForLogout: () => void;
  syncOwner: (verifiedUserId: string | null) => void;
  markHydrated: () => void;
  retrySync: () => Promise<void>;
}

function clearCartDebounce(): void {
  if (cartDebounceTimer) {
    clearTimeout(cartDebounceTimer);
    cartDebounceTimer = null;
  }
  dirtyProductId = null;
  multipleProductsDirty = false;
}

async function fetchCartApi(
  method: "GET" | "POST",
  body?: unknown
): Promise<{ ok: boolean; items?: CartStoredItem[]; error?: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, LIST_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch("/api/account/cart", {
      method,
      cache: "no-store",
      headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
      body: method === "POST" ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const payload: unknown = await response.json().catch(() => null);
    if (
      !response.ok ||
      !payload ||
      typeof payload !== "object" ||
      !("ok" in payload) ||
      !(payload as { ok: unknown }).ok
    ) {
      const errorMessage =
        payload &&
        typeof payload === "object" &&
        "error" in payload &&
        typeof (payload as { error: unknown }).error === "string"
          ? (payload as { error: string }).error
          : "Could not save your cart changes. Please try again.";
      return { ok: false, error: errorMessage };
    }

    const items =
      "items" in payload && Array.isArray(payload.items)
        ? (payload.items as CartStoredItem[])
        : [];
    return { ok: true, items };
  } catch {
    return {
      ok: false,
      error: "Could not save your cart changes. Please try again.",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function runCartLoadOrMerge({
  ownerId,
  kind,
  guestItems,
  seq,
}: {
  ownerId: string;
  kind: "load" | "merge" | "sync";
  guestItems?: CartStoredItem[];
  seq: number;
}): Promise<void> {
  pendingCartSyncKind = kind;
  useCartStore.setState({ isSyncing: true });

  const result =
    kind === "load"
      ? await fetchCartApi("GET")
      : await fetchCartApi("POST", {
          action: kind,
          items: guestItems ?? useCartStore.getState().items,
        });

  if (
    seq !== cartMutationSeq ||
    useCartStore.getState().ownerId !== ownerId
  ) {
    return;
  }

  if (!result.ok || !result.items) {
    useCartStore.setState({
      isSyncing: false,
      ownerSynced: true,
      syncError:
        result.error ?? "Could not sync your saved cart. Please retry.",
    });
    return;
  }

  pendingCartSyncKind = null;
  lastSyncedCartOwnerId = ownerId;
  useCartStore.setState({
    items: result.items,
    ownerId,
    ownerSynced: true,
    isSyncing: false,
    syncError: null,
  });
}

function scheduleDebouncedCartSave(productId: string): void {
  const ownerId = useCartStore.getState().ownerId;
  if (!ownerId) {
    return;
  }

  if (cartDebounceTimer) {
    clearTimeout(cartDebounceTimer);
    cartDebounceTimer = null;
  }

  if (dirtyProductId === null) {
    dirtyProductId = productId;
  } else if (dirtyProductId !== productId) {
    multipleProductsDirty = true;
  }

  const seq = ++cartMutationSeq;
  pendingCartSyncKind = "sync";

  cartDebounceTimer = setTimeout(() => {
    const targetProductId = dirtyProductId;
    const useFullSync = multipleProductsDirty || !targetProductId;
    cartDebounceTimer = null;
    dirtyProductId = null;
    multipleProductsDirty = false;

    const currentState = useCartStore.getState();
    if (!currentState.ownerId || currentState.ownerId !== ownerId) {
      return;
    }

    const line = targetProductId
      ? currentState.items.find((item) => item.productId === targetProductId)
      : undefined;

    const payload = useFullSync
      ? { action: "sync", items: currentState.items }
      : line
        ? {
            action: "set",
            productId: line.productId,
            quantity: line.quantity,
          }
        : { action: "sync", items: currentState.items };

    void (async () => {
      useCartStore.setState({ isSyncing: true });
      const result = await fetchCartApi("POST", payload);

      if (
        seq !== cartMutationSeq ||
        cartDebounceTimer !== null ||
        useCartStore.getState().ownerId !== ownerId
      ) {
        return;
      }

      if (!result.ok || !result.items) {
        pendingCartSyncKind = "sync";
        useCartStore.setState({
          isSyncing: false,
          syncError:
            result.error ?? "Could not save your cart changes. Please retry.",
        });
        return;
      }

      pendingCartSyncKind = null;
      useCartStore.setState({
        items: result.items,
        isSyncing: false,
        syncError: null,
      });
    })();
  }, CART_SAVE_DEBOUNCE_MS);
}

function reconcileCartOwner(verifiedUserId: string | null): void {
  const state = useCartStore.getState();

  if (verifiedUserId === null) {
    clearCartDebounce();
    cartMutationSeq += 1;
    pendingCartSyncKind = null;
    lastSyncedCartOwnerId = null;

    if (state.ownerId !== null) {
      useCartStore.setState({
        items: [],
        couponCode: "",
        ownerId: null,
        hasHydrated: true,
        ownerSynced: true,
        isSyncing: false,
        syncError: null,
      });
      useCartStore.persist.clearStorage();
      return;
    }

    useCartStore.setState({
      ownerId: null,
      hasHydrated: true,
      ownerSynced: true,
      isSyncing: false,
      syncError: null,
    });
    return;
  }

  // Logged in as the same user already synced in this tab.
  if (
    state.ownerId === verifiedUserId &&
    lastSyncedCartOwnerId === verifiedUserId &&
    state.ownerSynced
  ) {
    return;
  }

  // Guest items present when logging in: merge into saved DB cart and overwrite guest copy.
  if (state.ownerId === null) {
    clearCartDebounce();
    const seq = ++cartMutationSeq;
    const guestItems = [...state.items];

    if (guestItems.length > 0) {
      useCartStore.setState({
        ownerId: verifiedUserId,
        hasHydrated: true,
        ownerSynced: false,
        syncError: null,
      });
      void runCartLoadOrMerge({
        ownerId: verifiedUserId,
        kind: "merge",
        guestItems,
        seq,
      });
      return;
    }

    useCartStore.setState({
      ownerId: verifiedUserId,
      hasHydrated: true,
      ownerSynced: false,
      syncError: null,
    });
    void runCartLoadOrMerge({
      ownerId: verifiedUserId,
      kind: "load",
      seq,
    });
    return;
  }

  // Different account previously persisted: wipe items immediately so they never flash.
  if (state.ownerId !== verifiedUserId) {
    clearCartDebounce();
    const seq = ++cartMutationSeq;
    useCartStore.setState({
      items: [],
      couponCode: "",
      ownerId: verifiedUserId,
      hasHydrated: true,
      ownerSynced: false,
      isSyncing: true,
      syncError: null,
    });
    void runCartLoadOrMerge({
      ownerId: verifiedUserId,
      kind: "load",
      seq,
    });
    return;
  }

  // Same cached owner after page reload: display cached items quickly while syncing from DB.
  clearCartDebounce();
  const seq = ++cartMutationSeq;
  useCartStore.setState({
    hasHydrated: true,
    ownerSynced: true,
    syncError: null,
  });
  void runCartLoadOrMerge({
    ownerId: verifiedUserId,
    kind: "load",
    seq,
  });
}

/**
 * Persistent cart store using localStorage for guests and per-user DB persistence when signed in.
 */
export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: "",
      ownerId: null,
      hasHydrated: false,
      ownerSynced: false,
      isSyncing: false,
      syncError: null,

      addItem: (productId, maxStock) => {
        if (maxStock !== undefined && maxStock <= 0) {
          return;
        }
        const cap =
          maxStock !== undefined
            ? Math.min(MAX_QUANTITY, maxStock)
            : MAX_QUANTITY;

        let changed = false;
        set((state) => {
          const existing = state.items.find(
            (item) => item.productId === productId
          );

          if (existing) {
            const nextQty = Math.min(cap, existing.quantity + 1);
            if (nextQty === existing.quantity) {
              return state;
            }
            changed = true;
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

          changed = true;
          return {
            items: [...state.items, { productId, quantity: Math.min(cap, 1) }],
          };
        });

        if (changed && get().ownerId) {
          scheduleDebouncedCartSave(productId);
        }
      },

      setQuantity: (productId, quantity, maxStock) => {
        const whole = Math.floor(quantity);
        if (!Number.isFinite(whole) || whole < 1) {
          get().removeItem(productId);
          return;
        }

        const cap =
          maxStock !== undefined
            ? Math.min(MAX_QUANTITY, maxStock)
            : MAX_QUANTITY;
        const clamped = Math.max(1, Math.min(cap, whole));

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId ? { ...item, quantity: clamped } : item
          ),
        }));

        if (get().ownerId) {
          scheduleDebouncedCartSave(productId);
        }
      },

      removeItem: (productId) => {
        const hadPendingOtherChanges =
          cartDebounceTimer !== null &&
          (multipleProductsDirty ||
            (dirtyProductId !== null && dirtyProductId !== productId));

        clearCartDebounce();

        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        }));

        const ownerId = get().ownerId;
        if (!ownerId) {
          return;
        }

        const seq = ++cartMutationSeq;
        pendingCartSyncKind = "sync";
        const currentItems = get().items;

        void (async () => {
          useCartStore.setState({ isSyncing: true });
          const result = await fetchCartApi(
            "POST",
            hadPendingOtherChanges
              ? { action: "sync", items: currentItems }
              : { action: "remove", productId }
          );

          if (
            seq !== cartMutationSeq ||
            cartDebounceTimer !== null ||
            useCartStore.getState().ownerId !== ownerId
          ) {
            return;
          }

          if (!result.ok || !result.items) {
            pendingCartSyncKind = "sync";
            useCartStore.setState({
              isSyncing: false,
              syncError:
                result.error ??
                "Could not save your cart changes. Please retry.",
            });
            return;
          }

          pendingCartSyncKind = null;
          useCartStore.setState({
            items: result.items,
            isSyncing: false,
            syncError: null,
          });
        })();
      },

      setCouponCode: (code) => {
        set({ couponCode: code.trim().toUpperCase().slice(0, 32) });
      },

      clearCart: () => {
        clearCartDebounce();
        cartMutationSeq += 1;
        pendingCartSyncKind = null;
        set({ items: [], couponCode: "", syncError: null });
      },

      clearForLogout: () => {
        clearCartDebounce();
        cartMutationSeq += 1;
        pendingCartSyncKind = null;
        lastSyncedCartOwnerId = null;
        pendingVerifiedCartOwner = null;
        set({
          items: [],
          couponCode: "",
          ownerId: null,
          ownerSynced: true,
          isSyncing: false,
          syncError: null,
        });
        useCartStore.persist.clearStorage();
      },

      syncOwner: (verifiedUserId) => {
        pendingVerifiedCartOwner = verifiedUserId;
        if (!get().hasHydrated) {
          return;
        }
        reconcileCartOwner(verifiedUserId);
      },

      markHydrated: () => {
        if (pendingVerifiedCartOwner !== undefined) {
          reconcileCartOwner(pendingVerifiedCartOwner);
          return;
        }
        set({ hasHydrated: true });
      },

      retrySync: async () => {
        const state = get();
        if (!state.ownerId) {
          set({ syncError: null });
          return;
        }

        clearCartDebounce();
        const kind = pendingCartSyncKind ?? "sync";
        const seq = ++cartMutationSeq;
        await runCartLoadOrMerge({
          ownerId: state.ownerId,
          kind,
          guestItems: state.items,
          seq,
        });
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
