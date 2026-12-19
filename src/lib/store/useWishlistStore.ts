"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_WISHLIST = 50;
const LIST_REQUEST_TIMEOUT_MS = 8_000;

export const WISHLIST_STORAGE_KEY = "crimson-canvas-wishlist";

type WishlistSyncKind = "load" | "merge" | "sync" | null;

let pendingVerifiedWishlistOwner: string | null | undefined = undefined;
let lastSyncedWishlistOwnerId: string | null = null;
let wishlistMutationSeq = 0;
let pendingWishlistSyncKind: WishlistSyncKind = null;

interface WishlistStoreState {
  productIds: string[];
  ownerId: string | null;
  hasHydrated: boolean;
  ownerSynced: boolean;
  isSyncing: boolean;
  syncError: string | null;
  toggleItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearWishlist: () => void;
  clearForLogout: () => void;
  syncOwner: (verifiedUserId: string | null) => void;
  markHydrated: () => void;
  retrySync: () => Promise<void>;
}

async function fetchWishlistApi(
  method: "GET" | "POST",
  body?: unknown
): Promise<{ ok: boolean; productIds?: string[]; error?: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, LIST_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch("/api/account/wishlist", {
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
          : "Could not save your wishlist changes. Please try again.";
      return { ok: false, error: errorMessage };
    }

    const productIds =
      "productIds" in payload && Array.isArray(payload.productIds)
        ? (payload.productIds as string[])
        : [];
    return { ok: true, productIds };
  } catch {
    return {
      ok: false,
      error: "Could not save your wishlist changes. Please try again.",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function runWishlistLoadOrMerge({
  ownerId,
  kind,
  guestIds,
  seq,
}: {
  ownerId: string;
  kind: "load" | "merge" | "sync";
  guestIds?: string[];
  seq: number;
}): Promise<void> {
  pendingWishlistSyncKind = kind;
  useWishlistStore.setState({ isSyncing: true });

  const result =
    kind === "load"
      ? await fetchWishlistApi("GET")
      : await fetchWishlistApi("POST", {
          action: kind,
          productIds: guestIds ?? useWishlistStore.getState().productIds,
        });

  if (
    seq !== wishlistMutationSeq ||
    useWishlistStore.getState().ownerId !== ownerId
  ) {
    return;
  }

  if (!result.ok || !result.productIds) {
    useWishlistStore.setState({
      isSyncing: false,
      ownerSynced: true,
      syncError:
        result.error ?? "Could not sync your saved wishlist. Please retry.",
    });
    return;
  }

  pendingWishlistSyncKind = null;
  lastSyncedWishlistOwnerId = ownerId;
  useWishlistStore.setState({
    productIds: result.productIds,
    ownerId,
    ownerSynced: true,
    isSyncing: false,
    syncError: null,
  });
}

function reconcileWishlistOwner(verifiedUserId: string | null): void {
  const state = useWishlistStore.getState();

  if (verifiedUserId === null) {
    wishlistMutationSeq += 1;
    pendingWishlistSyncKind = null;
    lastSyncedWishlistOwnerId = null;

    if (state.ownerId !== null) {
      useWishlistStore.setState({
        productIds: [],
        ownerId: null,
        hasHydrated: true,
        ownerSynced: true,
        isSyncing: false,
        syncError: null,
      });
      useWishlistStore.persist.clearStorage();
      return;
    }

    useWishlistStore.setState({
      ownerId: null,
      hasHydrated: true,
      ownerSynced: true,
      isSyncing: false,
      syncError: null,
    });
    return;
  }

  if (
    state.ownerId === verifiedUserId &&
    lastSyncedWishlistOwnerId === verifiedUserId &&
    state.ownerSynced
  ) {
    return;
  }

  if (state.ownerId === null) {
    const seq = ++wishlistMutationSeq;
    const guestIds = [...state.productIds];

    if (guestIds.length > 0) {
      useWishlistStore.setState({
        ownerId: verifiedUserId,
        hasHydrated: true,
        ownerSynced: false,
        syncError: null,
      });
      void runWishlistLoadOrMerge({
        ownerId: verifiedUserId,
        kind: "merge",
        guestIds,
        seq,
      });
      return;
    }

    useWishlistStore.setState({
      ownerId: verifiedUserId,
      hasHydrated: true,
      ownerSynced: false,
      syncError: null,
    });
    void runWishlistLoadOrMerge({
      ownerId: verifiedUserId,
      kind: "load",
      seq,
    });
    return;
  }

  // Different account: clear previous items immediately before fetching.
  if (state.ownerId !== verifiedUserId) {
    const seq = ++wishlistMutationSeq;
    useWishlistStore.setState({
      productIds: [],
      ownerId: verifiedUserId,
      hasHydrated: true,
      ownerSynced: false,
      isSyncing: true,
      syncError: null,
    });
    void runWishlistLoadOrMerge({
      ownerId: verifiedUserId,
      kind: "load",
      seq,
    });
    return;
  }

  // Same cached owner after page reload: display cached items quickly while syncing from DB.
  const seq = ++wishlistMutationSeq;
  useWishlistStore.setState({
    hasHydrated: true,
    ownerSynced: true,
    syncError: null,
  });
  void runWishlistLoadOrMerge({
    ownerId: verifiedUserId,
    kind: "load",
    seq,
  });
}

/**
 * Persistent wishlist store using localStorage for guests and per-user DB persistence when signed in.
 */
export const useWishlistStore = create<WishlistStoreState>()(
  persist(
    (set, get) => ({
      productIds: [],
      ownerId: null,
      hasHydrated: false,
      ownerSynced: false,
      isSyncing: false,
      syncError: null,

      toggleItem: (productId) => {
        let changed = false;
        set((state) => {
          const exists = state.productIds.includes(productId);
          if (exists) {
            changed = true;
            return {
              productIds: state.productIds.filter((id) => id !== productId),
            };
          }
          if (state.productIds.length >= MAX_WISHLIST) {
            return state;
          }
          changed = true;
          return { productIds: [...state.productIds, productId] };
        });

        const ownerId = get().ownerId;
        if (!changed || !ownerId) {
          return;
        }

        const seq = ++wishlistMutationSeq;
        pendingWishlistSyncKind = "sync";

        void (async () => {
          useWishlistStore.setState({ isSyncing: true });
          const result = await fetchWishlistApi("POST", {
            action: "toggle",
            productId,
          });

          if (
            seq !== wishlistMutationSeq ||
            useWishlistStore.getState().ownerId !== ownerId
          ) {
            return;
          }

          if (!result.ok || !result.productIds) {
            pendingWishlistSyncKind = "sync";
            useWishlistStore.setState({
              isSyncing: false,
              syncError:
                result.error ??
                "Could not save your wishlist changes. Please retry.",
            });
            return;
          }

          pendingWishlistSyncKind = null;
          useWishlistStore.setState({
            productIds: result.productIds,
            isSyncing: false,
            syncError: null,
          });
        })();
      },

      removeItem: (productId) => {
        set((state) => ({
          productIds: state.productIds.filter((id) => id !== productId),
        }));

        const ownerId = get().ownerId;
        if (!ownerId) {
          return;
        }

        const seq = ++wishlistMutationSeq;
        pendingWishlistSyncKind = "sync";

        void (async () => {
          useWishlistStore.setState({ isSyncing: true });
          const result = await fetchWishlistApi("POST", {
            action: "remove",
            productId,
          });

          if (
            seq !== wishlistMutationSeq ||
            useWishlistStore.getState().ownerId !== ownerId
          ) {
            return;
          }

          if (!result.ok || !result.productIds) {
            pendingWishlistSyncKind = "sync";
            useWishlistStore.setState({
              isSyncing: false,
              syncError:
                result.error ??
                "Could not save your wishlist changes. Please retry.",
            });
            return;
          }

          pendingWishlistSyncKind = null;
          useWishlistStore.setState({
            productIds: result.productIds,
            isSyncing: false,
            syncError: null,
          });
        })();
      },

      clearWishlist: () => {
        wishlistMutationSeq += 1;
        pendingWishlistSyncKind = null;
        set({ productIds: [], syncError: null });
      },

      clearForLogout: () => {
        wishlistMutationSeq += 1;
        pendingWishlistSyncKind = null;
        lastSyncedWishlistOwnerId = null;
        pendingVerifiedWishlistOwner = null;
        set({
          productIds: [],
          ownerId: null,
          ownerSynced: true,
          isSyncing: false,
          syncError: null,
        });
        useWishlistStore.persist.clearStorage();
      },

      syncOwner: (verifiedUserId) => {
        pendingVerifiedWishlistOwner = verifiedUserId;
        if (!get().hasHydrated) {
          return;
        }
        reconcileWishlistOwner(verifiedUserId);
      },

      markHydrated: () => {
        if (pendingVerifiedWishlistOwner !== undefined) {
          reconcileWishlistOwner(pendingVerifiedWishlistOwner);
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

        const kind = pendingWishlistSyncKind ?? "sync";
        const seq = ++wishlistMutationSeq;
        await runWishlistLoadOrMerge({
          ownerId: state.ownerId,
          kind,
          guestIds: state.productIds,
          seq,
        });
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
