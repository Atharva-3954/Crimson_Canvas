"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { ListSyncNotice } from "@/components/shop/ListSyncNotice";
import { Button, getButtonClasses } from "@/components/ui/Button";
import { formatPriceInr } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD_PAISE } from "@/lib/pricing";
import { useCartStore } from "@/lib/store/useCartStore";
import type { CartSummaryResponse } from "@/types/cart";

interface CouponNotice {
  ok: boolean;
  text: string;
}

/**
 * Interactive cart page view backed by localStorage IDs and server-calculated totals.
 */
export function CartView() {
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const ownerSynced = useCartStore((state) => state.ownerSynced);
  const storeReady = hasHydrated && ownerSynced;
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const setCouponCode = useCartStore((state) => state.setCouponCode);

  const [summary, setSummary] = useState<CartSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [prevCouponCode, setPrevCouponCode] = useState("");
  const [couponNotice, setCouponNotice] = useState<CouponNotice | null>(null);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  if (couponCode !== prevCouponCode) {
    setPrevCouponCode(couponCode);
    setCouponInput(couponCode);
  }

  const fetchSummary = useCallback(
    async (
      currentItems: typeof items,
      currentCouponCode: string
    ): Promise<void> => {
      abortRef.current?.abort();

      if (currentItems.length === 0) {
        requestIdRef.current += 1;
        setSummary({
          items: [],
          unavailableItems: [],
          subtotalPaise: 0,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 0,
          coupon: null,
        });
        setIsLoading(false);
        setHasError(false);
        if (currentCouponCode) {
          setCouponCode("");
          setCouponNotice({
            ok: false,
            text: "Coupon was removed because your cart is empty.",
          });
        }
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestIdRef.current;

      setIsLoading(true);
      setHasError(false);

      try {
        const response = await fetch("/api/cart/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: currentItems,
            couponCode: currentCouponCode,
          }),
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

        const data = (await response.json()) as CartSummaryResponse;
        if (reqId !== requestIdRef.current) {
          return;
        }

        setSummary(data);
        setIsLoading(false);

        // Clamp stored quantities if product stock dropped on the server.
        for (const line of data.items) {
          const stored = currentItems.find(
            (entry) => entry.productId.toLowerCase() === line.productId.toLowerCase()
          );
          if (stored && stored.quantity !== line.quantity) {
            setQuantity(stored.productId, line.quantity, line.stock);
          }
        }

        if (data.coupon) {
          if (data.coupon.applied) {
            setCouponNotice({ ok: true, text: data.coupon.message });
          } else {
            setCouponNotice({ ok: false, text: data.coupon.message });
            setCouponCode("");
          }
        }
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
    },
    [setCouponCode, setQuantity]
  );

  useEffect(() => {
    if (!storeReady) {
      return;
    }

    const timer = setTimeout(() => {
      void fetchSummary(items, couponCode);
    }, 0);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [storeReady, items, couponCode, fetchSummary]);

  const handleApplyCoupon = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setCouponNotice({ ok: false, text: "Enter a coupon code first." });
      return;
    }
    setCouponNotice(null);
    if (trimmed === couponCode) {
      void fetchSummary(items, trimmed);
      return;
    }
    setCouponCode(trimmed);
  };

  const handleRemoveCoupon = () => {
    setCouponNotice(null);
    setCouponInput("");
    setCouponCode("");
  };

  if (!storeReady || (isLoading && !summary && items.length > 0)) {
    return (
      <div
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        aria-busy="true"
        aria-label="Loading cart"
      >
        <div className="space-y-4 lg:col-span-8">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="h-32 border border-ink/10 bg-paper motion-safe:animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 border border-ink/10 bg-paper lg:col-span-4 motion-safe:animate-pulse" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <ListSyncNotice scope="cart" />
        <div className="border border-ink/10 bg-paper px-6 py-14 text-center">
          <ShoppingBag
            aria-hidden="true"
            className="mx-auto h-10 w-10 text-ink/40"
          />
          <h2 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
            Your Cart is Empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75">
            Explore our available paintings to add original artwork to your cart.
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
                Unable to Load Cart Totals
              </h2>
              <p className="mt-1 text-sm text-ink/75">
                Your saved cart items are still safe. Please try again.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => void fetchSummary(items, couponCode)}
            className="gap-2 self-start sm:self-center"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const unavailableItems = summary?.unavailableItems ?? [];
  const lineItems = summary?.items ?? [];
  const hasUnavailable = unavailableItems.length > 0;
  const checkoutDisabled =
    isLoading || hasError || lineItems.length === 0 || hasUnavailable;

  const subtotalPaise = summary?.subtotalPaise ?? 0;
  const discountPaise = summary?.discountPaise ?? 0;
  const shippingPaise = summary?.shippingPaise ?? 0;
  const totalPaise = summary?.totalPaise ?? 0;

  return (
    <div className="space-y-6">
      {hasError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 border-l-4 border-brand bg-paper p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-ink/85">
            Could not refresh totals right now. Your saved cart was kept.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => void fetchSummary(items, couponCode)}
            className="gap-2 self-start sm:self-center"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : null}

      {hasUnavailable ? (
        <div
          role="alert"
          className="space-y-3 border-l-4 border-brand bg-paper p-5"
        >
          <p className="font-heading text-sm font-bold uppercase tracking-wider text-brand">
            Unavailable Items in Cart
          </p>
          <ul className="space-y-2 text-sm text-ink/85">
            {unavailableItems.map((entry) => (
              <li
                key={entry.productId}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-2 last:border-b-0 last:pb-0"
              >
                <span>
                  {entry.title ? `${entry.title} ` : "A saved painting "}
                  {entry.reason === "out_of_stock"
                    ? "is currently sold out."
                    : "is no longer available."}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(entry.productId)}
                  className="cursor-pointer font-heading text-xs font-semibold uppercase tracking-wider text-brand hover:text-ink"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ListSyncNotice scope="cart" />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Line items */}
        <div className="space-y-4 lg:col-span-8">
          {lineItems.map((item) => {
            const canDecrement = item.quantity > 1;
            const canIncrement = item.quantity < Math.min(item.stock, 10);

            return (
              <article
                key={item.productId}
                className="flex flex-col gap-4 border border-ink/10 bg-white p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  href={`/shop/${item.slug}`}
                  className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-paper"
                >
                  <Image
                    src={item.imagePath}
                    alt={item.title}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-heading text-xs uppercase tracking-widest text-brand-text">
                    {item.category}
                  </p>
                  <Link
                    href={`/shop/${item.slug}`}
                    className="font-heading text-xl font-bold uppercase tracking-wide text-ink hover:text-brand"
                  >
                    {item.title}
                  </Link>
                  <p className="text-sm text-ink/75">
                    Unit price: {formatPriceInr(item.unitPricePaise)} ·{" "}
                    {item.stock} in stock
                  </p>
                  {item.quantityClamped ? (
                    <p className="text-xs font-medium text-brand-text">
                      Quantity adjusted to available stock ({item.stock}).
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="inline-flex items-center border border-ink/20 bg-paper">
                    <button
                      type="button"
                      disabled={!canDecrement || isLoading}
                      onClick={() =>
                        setQuantity(
                          item.productId,
                          item.quantity - 1,
                          item.stock
                        )
                      }
                      aria-label={`Decrease quantity of ${item.title}`}
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      aria-label={`Quantity: ${item.quantity}`}
                      className="min-w-10 px-2 text-center font-heading text-sm font-semibold text-ink"
                    >
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={!canIncrement || isLoading}
                      onClick={() =>
                        setQuantity(
                          item.productId,
                          item.quantity + 1,
                          item.stock
                        )
                      }
                      aria-label={`Increase quantity of ${item.title}`}
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <p className="font-heading text-lg font-bold text-ink">
                      {formatPriceInr(item.lineTotalPaise)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.title} from cart`}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1 px-2 text-xs font-medium uppercase tracking-wider text-ink/70 transition-colors hover:text-brand-text"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Summary & coupon panel */}
        <aside className="space-y-5 border border-ink/10 bg-paper p-5 sm:p-6 lg:col-span-4">
          <h2 className="border-b border-ink/10 pb-3 font-heading text-xl font-bold uppercase tracking-wide text-ink">
            Order Summary
          </h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2.5">
            <label
              htmlFor="cart-coupon"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Coupon Code
            </label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Tag
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/45"
                />
                <input
                  id="cart-coupon"
                  type="text"
                  maxLength={32}
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value)}
                  placeholder="Enter code (e.g. CRIMSON10)"
                  className="block w-full border border-ink/20 bg-white py-2 pr-3 pl-9 text-sm uppercase text-ink placeholder:normal-case placeholder:text-ink/45 focus:border-brand focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm" disabled={isLoading}>
                Apply
              </Button>
            </div>

            {couponCode ? (
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="cursor-pointer text-xs font-medium uppercase tracking-wider text-brand hover:text-ink"
              >
                Remove coupon ({couponCode})
              </button>
            ) : null}

            {couponNotice ? (
              <p
                role="status"
                className={`text-xs ${
                  couponNotice.ok ? "text-ink/80" : "text-brand"
                }`}
              >
                {couponNotice.text}
              </p>
            ) : null}
          </form>

          <dl className="space-y-2.5 border-t border-ink/10 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink/75">Subtotal</dt>
              <dd className="font-semibold text-ink">
                {formatPriceInr(subtotalPaise)}
              </dd>
            </div>

            {discountPaise > 0 ? (
              <div className="flex items-center justify-between text-brand">
                <dt>Discount ({couponCode})</dt>
                <dd className="font-semibold">
                  -{formatPriceInr(discountPaise)}
                </dd>
              </div>
            ) : null}

            <div className="flex items-center justify-between">
              <dt className="text-ink/75">
                Shipping (free above{" "}
                {formatPriceInr(FREE_SHIPPING_THRESHOLD_PAISE)})
              </dt>
              <dd className="font-semibold text-ink">
                {shippingPaise === 0 ? "Free" : formatPriceInr(shippingPaise)}
              </dd>
            </div>

            <div className="flex items-center justify-between border-t border-ink/10 pt-3 font-heading text-lg font-bold uppercase text-ink">
              <dt>Total</dt>
              <dd>{formatPriceInr(totalPaise)}</dd>
            </div>
          </dl>

          <div className="space-y-2 pt-1">
            {checkoutDisabled ? (
              <Button type="button" fullWidth disabled>
                Proceed to Checkout
              </Button>
            ) : (
              <Link
                href="/checkout"
                className={getButtonClasses({ variant: "solid", fullWidth: true })}
              >
                Proceed to Checkout
              </Link>
            )}

            {hasUnavailable ? (
              <p className="text-xs text-brand">
                Remove unavailable items above before proceeding to checkout.
              </p>
            ) : isLoading ? (
              <p className="text-xs text-ink/65">
                Updating cart totals from server...
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
