import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";
import { requireAuth } from "@/lib/auth";
import { formatPriceInr } from "@/lib/format";
import { calculateShippingPaise } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { OrderItemRow, OrderRow } from "@/types/database";
import type { RawSearchParams } from "@/types/shop";

export const metadata: Metadata = {
  title: "Order Confirmed | Crimson Canvas",
  description: "Order confirmation and summary for your Crimson Canvas order.",
  robots: { index: false, follow: false },
};

interface SuccessPageProps {
  searchParams: Promise<RawSearchParams>;
}

type SuccessOrderRow = Pick<
  OrderRow,
  | "id"
  | "order_number"
  | "status"
  | "customer_name"
  | "customer_email"
  | "shipping_address"
  | "subtotal_paise"
  | "discount_paise"
  | "total_paise"
  | "created_at"
>;

type SuccessItemRow = Pick<
  OrderItemRow,
  "id" | "product_title" | "unit_price_paise" | "quantity" | "line_total_paise"
>;

async function CheckoutSuccessContent({ searchParams }: SuccessPageProps) {
  const params = await searchParams;
  const rawOrder = Array.isArray(params.order) ? params.order[0] : params.order;
  const orderNumber = (rawOrder ?? "").trim();

  const user = await requireAuth(
    orderNumber
      ? `/checkout/success?order=${encodeURIComponent(orderNumber)}`
      : "/account/orders"
  );

  if (!orderNumber) {
    return (
      <div className="border border-ink/10 bg-paper p-8 text-center">
        <h2 className="font-heading text-2xl font-bold uppercase text-ink">
          No Order Specified
        </h2>
        <p className="mt-2 text-sm text-ink/75">
          Check your order history to view past orders.
        </p>
        <div className="mt-6">
          <Link
            href="/account/orders"
            className={getButtonClasses({ variant: "solid" })}
          >
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: orderData, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, customer_name, customer_email, shipping_address, subtotal_paise, discount_paise, total_paise, created_at"
    )
    .eq("order_number", orderNumber)
    .eq("user_id", user.id)
    .maybeSingle();

  const order = orderData as SuccessOrderRow | null;

  if (error || !order) {
    return (
      <div className="border border-ink/10 bg-paper p-8 text-center">
        <h2 className="font-heading text-2xl font-bold uppercase text-ink">
          Order Not Found
        </h2>
        <p className="mt-2 text-sm text-ink/75">
          We could not find that order on your account.
        </p>
        <div className="mt-6">
          <Link
            href="/account/orders"
            className={getButtonClasses({ variant: "solid" })}
          >
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const { data: itemsData } = await supabase
    .from("order_items")
    .select(
      "id, product_title, unit_price_paise, quantity, line_total_paise"
    )
    .eq("order_id", order.id);

  const items = (itemsData ?? []) as SuccessItemRow[];
  const shippingPaise = calculateShippingPaise(order.subtotal_paise);

  return (
    <div className="mx-auto max-w-3xl space-y-6 border border-ink/10 bg-paper p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-5">
        <div className="flex items-start gap-3">
          <CheckCircle2
            aria-hidden="true"
            className="mt-0.5 h-7 w-7 shrink-0 text-brand"
          />
          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-widest text-brand">
              Order Summary
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold uppercase tracking-wide text-ink sm:text-3xl">
              Order #{order.order_number}
            </h2>
            <p className="mt-1 text-xs text-ink/65">
              Placed on {new Date(order.created_at).toLocaleDateString("en-IN")}
            </p>
          </div>
        </div>

        <span className="bg-white px-3 py-1 font-heading text-xs font-bold uppercase tracking-widest text-brand">
          Status: {order.status}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
        <div>
          <p className="font-heading text-xs uppercase tracking-wider text-ink/60">
            Recipient
          </p>
          <p className="mt-1 font-medium text-ink">{order.customer_name}</p>
          <p className="text-ink/75">{order.customer_email}</p>
        </div>
        <div>
          <p className="font-heading text-xs uppercase tracking-wider text-ink/60">
            Shipping Address
          </p>
          <p className="mt-1 text-ink/80">{order.shipping_address}</p>
        </div>
      </div>

      <div className="border-t border-ink/10 pt-5">
        <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-ink">
          Items Purchased
        </h3>
        <ul className="mt-3 space-y-3 text-sm">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-4 border-b border-ink/10 pb-2 last:border-b-0 last:pb-0"
            >
              <div>
                <p className="font-medium text-ink">{item.product_title}</p>
                <p className="text-xs text-ink/65">
                  {item.quantity} × {formatPriceInr(item.unit_price_paise)}
                </p>
              </div>
              <p className="font-semibold text-ink">
                {formatPriceInr(item.line_total_paise)}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <dl className="space-y-2 border-t border-ink/10 pt-4 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink/75">Subtotal</dt>
          <dd className="font-semibold text-ink">
            {formatPriceInr(order.subtotal_paise)}
          </dd>
        </div>
        {order.discount_paise > 0 ? (
          <div className="flex items-center justify-between text-brand">
            <dt>Discount</dt>
            <dd className="font-semibold">
              -{formatPriceInr(order.discount_paise)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between">
          <dt className="text-ink/75">Shipping</dt>
          <dd className="font-semibold text-ink">
            {shippingPaise === 0 ? "Free" : formatPriceInr(shippingPaise)}
          </dd>
        </div>
        <div className="flex items-center justify-between border-t border-ink/10 pt-3 font-heading text-lg font-bold uppercase text-ink">
          <dt>Total</dt>
          <dd>{formatPriceInr(order.total_paise)}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href="/account/orders"
          className={getButtonClasses({ variant: "solid" })}
        >
          View My Orders
        </Link>
        <Link
          href="/shop"
          className={getButtonClasses({ variant: "outline" })}
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  return (
    <>
      <PageBanner
        title="Order Confirmed"
        subtitle="Thank you for your order with Crimson Canvas."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Checkout", href: "/checkout" },
          { label: "Success" },
        ]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="mx-auto h-80 max-w-3xl border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <CheckoutSuccessContent searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
