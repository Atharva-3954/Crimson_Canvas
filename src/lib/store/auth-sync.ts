"use client";

import { useCartStore } from "@/lib/store/useCartStore";
import { useWishlistStore } from "@/lib/store/useWishlistStore";

export const AUTH_SYNC_CHANNEL_NAME = "crimson-canvas-auth-sync";
const SESSION_FETCH_TIMEOUT_MS = 8_000;

export interface AuthBroadcastPayload {
  type: "auth-changed";
}

/**
 * Reconciles persisted cart and wishlist stores against a server-verified user ID (or null).
 */
export function syncStoresWithVerifiedUser(
  verifiedUserId: string | null
): void {
  useCartStore.getState().syncOwner(verifiedUserId);
  useWishlistStore.getState().syncOwner(verifiedUserId);
}

/**
 * Clears both stores and removes persisted keys from localStorage on explicit logout.
 */
export function clearStoresAndStorageOnLogout(): void {
  useCartStore.getState().clearForLogout();
  useWishlistStore.getState().clearForLogout();
}

/**
 * Fetches only the server-verified user ID (or null) from GET /api/auth/session.
 * Returns undefined on timeout or transient network failure so items are not dropped falsely.
 */
export async function fetchServerVerifiedUserId(): Promise<
  string | null | undefined
> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, SESSION_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch("/api/auth/session", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      return undefined;
    }

    const payload: unknown = await response.json();
    if (payload === null) {
      return null;
    }
    if (
      payload &&
      typeof payload === "object" &&
      "id" in payload &&
      typeof (payload as { id: unknown }).id === "string"
    ) {
      return (payload as { id: string }).id;
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeoutId);
  }
}
