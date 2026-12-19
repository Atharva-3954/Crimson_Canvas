import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { MockPayView } from "@/components/checkout/MockPayView";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";
import { requireAuth } from "@/lib/auth";
import { signMockPaymentToken } from "@/lib/payments/mock-gateway";
import { createClient } from "@/lib/supabase/server";
import type { OrderItemRow, OrderRow } from "@/types/database";

export const metadata: Metadata = {
  title: "Test Payment | Crimson Canvas",
  description: "Test payment confirmation for your Crimson Canvas order.",
  robots: { index: false, follow: false },
};

interface PayPageProps {
  params: Promise<{ orderNumber: string }>;
}

type PayOrderRow = Pick<
  OrderRow,
  "id" | "order_number" | "user_id" | "status" | "total_paise" | "payment_order_id"
>;

type PayOrderItemRow = Pick<
  OrderItemRow,
  "id" | "product_title" | "quantity" | "line_total_paise"
>;

async function MockPayContent({ params }: PayPageProps) {
  const { orderNumber } = await params;
  const user = await requireAuth(
    `/checkout/pay/${encodeURIComponent(orderNumber)}`
  );

  const supabase = await createClient();
  const { data: orderData, error: orderError } = await supabase
    .from("orders")
    .select("id, order_number, user_id, status, total_paise, payment_order_id")
    .eq("order_number", orderNumber)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderError) {
    return (
      <div role="alert" className="border-l-4 border-brand bg-paper p-6">
        <p className="font-heading text-lg font-bold uppercase text-ink">
          Unable to Load Payment Details
        </p>
        <p className="mt-1 text-sm text-ink/75">
          Please refresh or view your orders page.
        </p>
      </div>
    );
  }

  const order = orderData as PayOrderRow | null;
  if (!order) {
    notFound();
  }

  // Re-opening after payment never charges or reduces stock again.
  if (order.status === "paid") {
    redirect(`/checkout/success?order=${encodeURIComponent(order.order_number)}`);
  }

  if (order.status !== "pending" || !order.payment_order_id) {
    return (
      <div className="mx-auto max-w-xl space-y-5 border border-ink/10 bg-paper p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-6 w-6 shrink-0 text-brand"
            aria-hidden="true"
          />
          <div>
            <p className="font-heading text-xs uppercase tracking-widest text-brand">
              Status: {order.status}
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold uppercase text-ink">
              Order #{order.order_number} Is Not Pending
            </h2>
            <p className="mt-2 text-sm text-ink/80">
              This payment attempt was {order.status}. Start a fresh payment
              attempt from checkout if you still wish to place this order.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/checkout"
            className={getButtonClasses({ variant: "solid" })}
          >
            Retry Payment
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

  const { data: itemsData } = await supabase
    .from("order_items")
    .select("id, product_title, quantity, line_total_paise")
    .eq("order_id", order.id);

  let paymentToken = "";
  try {
    paymentToken = signMockPaymentToken({
      orderId: order.id,
      orderNumber: order.order_number,
      paymentOrderId: order.payment_order_id,
      amountPaise: order.total_paise,
      userId: user.id,
    });
  } catch {
    return (
      <div role="alert" className="border-l-4 border-brand bg-paper p-6">
        <p className="font-heading text-lg font-bold uppercase text-ink">
          Payment Temporarily Unavailable
        </p>
        <p className="mt-1 text-sm text-ink/75">
          Payment is temporarily unavailable. Please try again.
        </p>
      </div>
    );
  }

  const items = ((itemsData ?? []) as PayOrderItemRow[]).map((row) => ({
    id: row.id,
    productTitle: row.product_title,
    quantity: row.quantity,
    lineTotalPaise: row.line_total_paise,
  }));

  return (
    <MockPayView
      orderNumber={order.order_number}
      amountPaise={order.total_paise}
      paymentToken={paymentToken}
      items={items}
    />
  );
}

export default function MockPayPage({ params }: PayPageProps) {
  return (
    <>
      <PageBanner
        title="Test Payment"
        subtitle="Test checkout: no payment is taken and nothing will be shipped."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Checkout", href: "/checkout" },
          { label: "Pay" },
        ]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="mx-auto h-72 max-w-xl border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <MockPayContent params={params} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
