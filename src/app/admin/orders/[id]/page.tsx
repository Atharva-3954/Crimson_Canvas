import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, MapPin, Tag, User } from "lucide-react";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminOrderStatusForm } from "@/components/admin/AdminOrderStatusForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminOrderDetail } from "@/lib/admin-data";
import { formatAdminDateTime } from "@/lib/admin-ui";
import { formatPriceInr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Order Details",
  description: "Inspect customer, shipping, payment, and fulfilment details.",
};

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

async function AdminOrderDetailContent({ params }: AdminOrderDetailPageProps) {
  const { id } = await params;
  const result = await getAdminOrderDetail(id);

  if (result.status === "unauthorized") {
    return <AdminDeniedCard />;
  }

  if (result.status === "error") {
    return (
      <div role="alert" className="border-l-4 border-brand bg-paper p-6">
        <p className="text-sm font-medium text-ink">{result.message}</p>
      </div>
    );
  }

  if (!result.data) {
    notFound();
  }

  const { order, items, coupon, shippingPaise } = result.data;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/70 hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Orders</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading title={`Order ${order.order_number}`} as="h1" />
          <p className="text-xs text-ink/60">
            Placed {formatAdminDateTime(order.created_at)}
          </p>
        </div>
      </div>

      {/* Fulfilment status transition form */}
      <AdminOrderStatusForm orderId={order.id} currentStatus={order.status} />

      {/* Customer, Shipping & Payment info */}
      <div className="grid gap-6 md:grid-cols-3">
        <section
          aria-label="Customer details"
          className="border border-ink/10 bg-white p-5"
        >
          <div className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-widest text-ink/60">
            <User className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Customer</span>
          </div>
          <p className="mt-3 font-heading text-base font-bold text-ink">
            {order.customer_name}
          </p>
          <p className="mt-1 break-all text-sm text-ink/80">
            {order.customer_email}
          </p>
          {order.customer_phone ? (
            <p className="mt-1 text-sm text-ink/80">{order.customer_phone}</p>
          ) : null}
        </section>

        <section
          aria-label="Shipping address"
          className="border border-ink/10 bg-white p-5"
        >
          <div className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-widest text-ink/60">
            <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Shipping Address</span>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/85">
            {order.shipping_address}
          </p>
        </section>

        <section
          aria-label="Payment details"
          className="border border-ink/10 bg-white p-5"
        >
          <div className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-widest text-ink/60">
            <CreditCard className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Payment</span>
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-ink/65">Status</dt>
              <dd className="font-semibold uppercase text-ink">
                {order.status}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink/65">Provider</dt>
              <dd className="text-ink/85">{order.payment_provider}</dd>
            </div>
            {order.payment_id ? (
              <div>
                <dt className="text-ink/65">Payment Ref</dt>
                <dd className="mt-0.5 break-all font-mono text-xs text-ink/80">
                  {order.payment_id}
                </dd>
              </div>
            ) : null}
            {order.payment_order_id ? (
              <div>
                <dt className="text-ink/65">Gateway Order</dt>
                <dd className="mt-0.5 break-all font-mono text-xs text-ink/80">
                  {order.payment_order_id}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      {/* Items purchased at checkout snapshot price */}
      <section aria-label="Order items" className="space-y-3">
        <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
          Artworks in Order
        </h2>

        <div className="overflow-x-auto border border-ink/10 bg-white">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-paper font-heading text-xs font-semibold uppercase tracking-wider text-ink/70">
                <th className="px-4 py-3">Painting</th>
                <th className="px-4 py-3">Unit Price (Paid)</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-ink">
                    {item.product_id ? (
                      <Link
                        href={`/admin/products/${item.product_id}/edit`}
                        className="hover:text-brand"
                      >
                        {item.product_title}
                      </Link>
                    ) : (
                      <span>{item.product_title}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink/85">
                    {formatPriceInr(item.unit_price_paise)}
                  </td>
                  <td className="px-4 py-3 text-ink/85">{item.quantity}</td>
                  <td className="px-4 py-3 text-right font-semibold text-ink">
                    {formatPriceInr(item.line_total_paise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Totals & Coupon breakdown */}
      <section
        aria-label="Order totals"
        className="ml-auto max-w-md border border-ink/10 bg-paper p-5 sm:p-6"
      >
        <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-ink">
          Order Summary
        </h2>
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-ink/75">Subtotal</dt>
            <dd className="font-medium text-ink">
              {formatPriceInr(order.subtotal_paise)}
            </dd>
          </div>

          {order.discount_paise > 0 || coupon ? (
            <div className="flex items-center justify-between">
              <dt className="inline-flex items-center gap-1.5 text-ink/75">
                <Tag className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>
                  Discount{coupon ? ` (${coupon.code})` : ""}
                </span>
              </dt>
              <dd className="font-medium text-emerald-700">
                −{formatPriceInr(order.discount_paise)}
              </dd>
            </div>
          ) : null}

          <div className="flex items-center justify-between">
            <dt className="text-ink/75">Shipping</dt>
            <dd className="font-medium text-ink">
              {shippingPaise === 0 ? "Free" : formatPriceInr(shippingPaise)}
            </dd>
          </div>

          <div className="flex items-center justify-between border-t border-ink/15 pt-3 font-heading text-lg font-bold text-ink">
            <dt>Total ({order.currency})</dt>
            <dd>{formatPriceInr(order.total_paise)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

export default function AdminOrderDetailPage({
  params,
}: AdminOrderDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <AdminOrderDetailContent params={params} />
    </Suspense>
  );
}
