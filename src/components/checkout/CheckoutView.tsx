"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { Button, getButtonClasses } from "@/components/ui/Button";
import { formatPriceInr } from "@/lib/format";
import { useCartStore } from "@/lib/store/useCartStore";
import type { CartSummaryResponse } from "@/types/cart";
import type { CheckoutFieldName, CreateOrderResponse } from "@/types/checkout";

interface CheckoutViewProps {
  userFullName: string;
  userEmail: string;
}

const CREATE_ORDER_TIMEOUT_MS = 15_000;
const NAV_FALLBACK_TIMEOUT_MS = 8_000;

const inputClasses =
  "mt-1.5 block w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:opacity-60";

/**
 * Protected checkout form and server-calculated order summary.
 */
export function CheckoutView({ userFullName, userEmail }: CheckoutViewProps) {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const ownerSynced = useCartStore((state) => state.ownerSynced);
  const storeReady = hasHydrated && ownerSynced;

  const [customerName, setCustomerName] = useState(userFullName);
  const [customerEmail, setCustomerEmail] = useState(userEmail);
  const [customerPhone, setCustomerPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [summary, setSummary] = useState<CartSummaryResponse | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<CheckoutFieldName, string>>
  >({});

  const submittingRef = useRef(false);
  const submitAbortRef = useRef<AbortController | null>(null);
  const fetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const clearSubmitTimers = useCallback(() => {
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
      fetchTimeoutRef.current = null;
    }
    if (navTimeoutRef.current) {
      clearTimeout(navTimeoutRef.current);
      navTimeoutRef.current = null;
    }
    submitAbortRef.current = null;
  }, []);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        submitAbortRef.current?.abort();
        clearSubmitTimers();
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      submitAbortRef.current?.abort();
      clearSubmitTimers();
      submittingRef.current = false;
      setIsSubmitting(false);
    };
  }, [clearSubmitTimers]);

  // Redirect empty carts back to /cart once hydrated and owner-synced.
  useEffect(() => {
    if (storeReady && items.length === 0) {
      router.replace("/cart");
    }
  }, [storeReady, items.length, router]);

  const fetchSummary = useCallback(
    async (currentItems: typeof items, currentCoupon: string) => {
      if (currentItems.length === 0) {
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestIdRef.current;

      setIsLoadingSummary(true);
      setSummaryError(false);

      try {
        const response = await fetch("/api/cart/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: currentItems,
            couponCode: currentCoupon,
          }),
          signal: controller.signal,
        });

        if (reqId !== requestIdRef.current) {
          return;
        }

        if (!response.ok) {
          setSummaryError(true);
          setIsLoadingSummary(false);
          return;
        }

        const data = (await response.json()) as CartSummaryResponse;
        if (reqId !== requestIdRef.current) {
          return;
        }

        setSummary(data);
        setIsLoadingSummary(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (reqId !== requestIdRef.current) {
          return;
        }
        setSummaryError(true);
        setIsLoadingSummary(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!storeReady || items.length === 0) {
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || isSubmitting) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    clearSubmitTimers();

    const controller = new AbortController();
    submitAbortRef.current = controller;
    let timedOut = false;

    fetchTimeoutRef.current = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CREATE_ORDER_TIMEOUT_MS);

    try {
      const response = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          addressLine1,
          city,
          state: stateName,
          postalCode,
          items,
          couponCode,
        }),
        signal: controller.signal,
      });

      const data = (await response.json()) as CreateOrderResponse;

      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
        fetchTimeoutRef.current = null;
      }
      submitAbortRef.current = null;

      if (!response.ok || !data.ok || !data.orderNumber) {
        setFormError(data.error ?? "Unable to start checkout. Please try again.");
        setFieldErrors(data.fieldErrors ?? {});
        submittingRef.current = false;
        setIsSubmitting(false);
        return;
      }

      navTimeoutRef.current = setTimeout(() => {
        navTimeoutRef.current = null;
        submittingRef.current = false;
        setIsSubmitting(false);
        setFormError("Taking longer than usual. Please try again.");
      }, NAV_FALLBACK_TIMEOUT_MS);

      router.push(`/checkout/pay/${encodeURIComponent(data.orderNumber)}`);
    } catch (err) {
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
        fetchTimeoutRef.current = null;
      }
      submitAbortRef.current = null;

      if (
        timedOut ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        setFormError(
          "Creating your order timed out. Please check your connection and try again."
        );
      } else {
        setFormError("Network error while creating your order. Please try again.");
      }
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!storeReady || items.length === 0 || (isLoadingSummary && !summary)) {
    return (
      <div
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        aria-busy="true"
        aria-label="Loading checkout"
      >
        <div className="h-96 border border-ink/10 bg-paper lg:col-span-7 motion-safe:animate-pulse" />
        <div className="h-72 border border-ink/10 bg-paper lg:col-span-5 motion-safe:animate-pulse" />
      </div>
    );
  }

  if (summaryError && !summary) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-4 border-l-4 border-brand bg-paper p-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
          />
          <div>
            <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-ink">
              Unable to Load Order Summary
            </h2>
            <p className="mt-1 text-sm text-ink/75">
              Please retry loading your cart totals before paying.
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
    );
  }

  const hasUnavailable = (summary?.unavailableItems.length ?? 0) > 0;
  const hasStockClamp =
    summary?.items.some((item) => item.quantityClamped) ?? false;
  const payDisabled =
    isSubmitting ||
    isLoadingSummary ||
    summaryError ||
    !summary ||
    summary.items.length === 0 ||
    hasUnavailable ||
    hasStockClamp;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 border-l-4 border-brand bg-paper p-4 text-sm text-ink">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-brand"
          aria-hidden="true"
        />
        <p>Test checkout: no payment is taken and nothing will be shipped.</p>
      </div>

      {hasUnavailable || hasStockClamp ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-brand bg-paper p-4 text-sm text-ink"
        >
          <p>
            Some paintings in your cart are sold out or exceed available stock.
            Please review your cart first.
          </p>
          <Link
            href="/cart"
            className={getButtonClasses({ variant: "solid", size: "sm" })}
          >
            Return to Cart
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 border border-ink/10 bg-paper p-5 sm:p-8 lg:col-span-7"
        >
          <h2 className="border-b border-ink/10 pb-3 font-heading text-xl font-bold uppercase tracking-wide text-ink">
            Billing &amp; Shipping Details
          </h2>

          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 border-l-4 border-brand bg-white p-3.5 text-sm text-ink"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <p>{formError}</p>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="checkout-name"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
              >
                Full Name *
              </label>
              <input
                id="checkout-name"
                name="customerName"
                type="text"
                required
                disabled={isSubmitting}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                className={inputClasses}
              />
              {fieldErrors.customerName ? (
                <p className="mt-1 text-xs text-brand">
                  {fieldErrors.customerName}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="checkout-email"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
              >
                Email Address *
              </label>
              <input
                id="checkout-email"
                name="customerEmail"
                type="email"
                required
                disabled={isSubmitting}
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                className={inputClasses}
              />
              {fieldErrors.customerEmail ? (
                <p className="mt-1 text-xs text-brand">
                  {fieldErrors.customerEmail}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="checkout-phone"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Phone Number *
            </label>
            <input
              id="checkout-phone"
              name="customerPhone"
              type="tel"
              required
              disabled={isSubmitting}
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder="Phone number"
              className={inputClasses}
            />
            {fieldErrors.customerPhone ? (
              <p className="mt-1 text-xs text-brand">
                {fieldErrors.customerPhone}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="checkout-address"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Street Address *
            </label>
            <input
              id="checkout-address"
              name="addressLine1"
              type="text"
              required
              disabled={isSubmitting}
              value={addressLine1}
              onChange={(event) => setAddressLine1(event.target.value)}
              placeholder="Flat / House No., Street, Area"
              className={inputClasses}
            />
            {fieldErrors.addressLine1 ? (
              <p className="mt-1 text-xs text-brand">
                {fieldErrors.addressLine1}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="checkout-city"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
              >
                City *
              </label>
              <input
                id="checkout-city"
                name="city"
                type="text"
                required
                disabled={isSubmitting}
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className={inputClasses}
              />
              {fieldErrors.city ? (
                <p className="mt-1 text-xs text-brand">{fieldErrors.city}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="checkout-state"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
              >
                State *
              </label>
              <input
                id="checkout-state"
                name="state"
                type="text"
                required
                disabled={isSubmitting}
                value={stateName}
                onChange={(event) => setStateName(event.target.value)}
                className={inputClasses}
              />
              {fieldErrors.state ? (
                <p className="mt-1 text-xs text-brand">{fieldErrors.state}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="checkout-postal"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
              >
                PIN / Postal Code *
              </label>
              <input
                id="checkout-postal"
                name="postalCode"
                type="text"
                required
                disabled={isSubmitting}
                value={postalCode}
                onChange={(event) => setPostalCode(event.target.value)}
                className={inputClasses}
              />
              {fieldErrors.postalCode ? (
                <p className="mt-1 text-xs text-brand">
                  {fieldErrors.postalCode}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/cart"
              className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/75 hover:text-brand"
            >
              Back to Cart
            </Link>
            <Button type="submit" disabled={payDisabled}>
              {isSubmitting ? "Creating Order..." : "Pay Now"}
            </Button>
          </div>
        </form>

        <aside className="space-y-4 border border-ink/10 bg-paper p-5 sm:p-6 lg:col-span-5">
          <h2 className="border-b border-ink/10 pb-3 font-heading text-xl font-bold uppercase tracking-wide text-ink">
            Order Summary
          </h2>

          <ul className="space-y-3 text-sm">
            {(summary?.items ?? []).map((item) => (
              <li
                key={item.productId}
                className="flex items-start justify-between gap-3 border-b border-ink/10 pb-3 last:border-b-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-heading font-semibold uppercase text-ink">
                    {item.title}
                  </p>
                  <p className="text-xs text-ink/65">
                    Qty {item.quantity} × {formatPriceInr(item.unitPricePaise)}
                  </p>
                </div>
                <p className="shrink-0 font-semibold text-ink">
                  {formatPriceInr(item.lineTotalPaise)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 border-t border-ink/10 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink/75">Subtotal</dt>
              <dd className="font-semibold text-ink">
                {formatPriceInr(summary?.subtotalPaise ?? 0)}
              </dd>
            </div>

            {(summary?.discountPaise ?? 0) > 0 ? (
              <div className="flex items-center justify-between text-brand">
                <dt>Coupon Discount</dt>
                <dd className="font-semibold">
                  -{formatPriceInr(summary?.discountPaise ?? 0)}
                </dd>
              </div>
            ) : null}

            <div className="flex items-center justify-between">
              <dt className="text-ink/75">Shipping</dt>
              <dd className="font-semibold text-ink">
                {(summary?.shippingPaise ?? 0) === 0
                  ? "Free"
                  : formatPriceInr(summary?.shippingPaise ?? 0)}
              </dd>
            </div>

            <div className="flex items-center justify-between border-t border-ink/10 pt-3 font-heading text-lg font-bold uppercase text-ink">
              <dt>Total</dt>
              <dd>{formatPriceInr(summary?.totalPaise ?? 0)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
