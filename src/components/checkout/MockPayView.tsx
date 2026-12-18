"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CreditCard, ShieldCheck, XCircle } from "lucide-react";
import { Button, getButtonClasses } from "@/components/ui/Button";
import { formatPriceInr } from "@/lib/format";
import { useCartStore } from "@/lib/store/useCartStore";
import type { ConfirmPaymentResponse } from "@/types/checkout";

interface MockPayLineItem {
  id: string;
  productTitle: string;
  quantity: number;
  lineTotalPaise: number;
}

interface MockPayViewProps {
  orderNumber: string;
  amountPaise: number;
  paymentToken: string;
  items: readonly MockPayLineItem[];
}

/**
 * Demo mock payment screen allowing explicit Pay or Fail payment simulation.
 */
export function MockPayView({
  orderNumber,
  amountPaise,
  paymentToken,
  items,
}: MockPayViewProps) {
  const router = useRouter();
  const clearCart = useCartStore((state) => state.clearCart);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failedMessage, setFailedMessage] = useState<string | null>(null);

  const handleAction = async (outcome: "pay" | "fail") => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setFailedMessage(null);

    try {
      const response = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          outcome,
          token: paymentToken,
        }),
      });

      const data = (await response.json()) as ConfirmPaymentResponse;

      if (outcome === "pay" && response.ok && data.ok && data.paid) {
        clearCart();
        router.replace(
          `/checkout/success?order=${encodeURIComponent(orderNumber)}`
        );
        router.refresh();
        return;
      }

      setFailedMessage(
        data.message ??
          data.error ??
          "Demo payment failed. No money was taken and your cart was kept."
      );
      setIsSubmitting(false);
    } catch {
      setFailedMessage(
        "Network error while confirming payment. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  if (failedMessage) {
    return (
      <div className="mx-auto max-w-xl space-y-6 border border-ink/10 bg-paper p-6 sm:p-8">
        <div role="alert" className="flex items-start gap-3">
          <XCircle
            aria-hidden="true"
            className="mt-0.5 h-6 w-6 shrink-0 text-brand"
          />
          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-widest text-brand">
              Demo Payment Not Completed
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
              Order #{orderNumber} Cancelled
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              {failedMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-ink/10 pt-5">
          <Link
            href="/checkout"
            className={getButtonClasses({ variant: "solid" })}
          >
            Retry Payment
          </Link>
          <Link
            href="/cart"
            className={getButtonClasses({ variant: "outline" })}
          >
            Back to Cart
          </Link>
          <Link
            href="/account/orders"
            className={getButtonClasses({ variant: "outline" })}
          >
            My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 border border-ink/10 bg-paper p-6 sm:p-8">
      <div className="flex items-start gap-3 border-l-4 border-brand bg-white p-4 text-sm text-ink">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-brand"
          aria-hidden="true"
        />
        <div>
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand">
            Demo Payment, No Real Money
          </p>
          <p className="mt-0.5 text-ink/80">
            Simulated payment terminal for portfolio demonstration only. Choose{" "}
            <strong>Pay</strong> to complete or <strong>Fail payment</strong> to
            test failure recovery.
          </p>
        </div>
      </div>

      <div className="border-y border-ink/10 py-5">
        <p className="font-heading text-xs uppercase tracking-widest text-ink/60">
          Order #{orderNumber}
        </p>
        <p className="mt-1 font-heading text-3xl font-bold text-ink sm:text-4xl">
          {formatPriceInr(amountPaise)}
        </p>
      </div>

      <ul className="space-y-2 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-4">
            <span className="text-ink/85">
              {item.productTitle} × {item.quantity}
            </span>
            <span className="font-semibold text-ink">
              {formatPriceInr(item.lineTotalPaise)}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row">
        <Button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleAction("pay")}
          className="flex-1 gap-2"
        >
          <CreditCard className="h-4 w-4" aria-hidden="true" />
          <span>{isSubmitting ? "Processing..." : "Pay"}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => void handleAction("fail")}
          className="flex-1 gap-2"
        >
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span>Fail payment</span>
        </Button>
      </div>
    </div>
  );
}
