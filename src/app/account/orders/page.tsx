import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, Package } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";
import { requireAuth } from "@/lib/auth";
import { formatPriceInr } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { OrderRow } from "@/types/database";

export const metadata: Metadata = {
  title: "My Orders | Crimson Canvas",
  description: "View orders placed with your Crimson Canvas account.",
  robots: { index: false, follow: false },
};

type AccountOrderSummary = Pick<
  OrderRow,
  "id" | "order_number" | "status" | "total_paise" | "created_at"
>;

async function AccountOrdersContent() {
  const user = await requireAuth("/account/orders");
  const supabase = await createClient();

  // Always filter by the signed-in user's ID so admins only see their own orders under "My Orders".
  const { data, error } = await supabase
    .from("orders")
    .select("id, order_number, status, total_paise, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Account orders fetch error:", {
      code: error.code,
      message: error.message,
    });
    return (
      <div
        role="alert"
        className="flex items-start gap-3 border-l-4 border-brand bg-paper p-6"
      >
        <AlertCircle
          aria-hidden="true"
          className="mt-0.5 h-5 w-5 shrink-0 text-brand"
        />
        <div>
          <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-ink">
            Unable to Load Orders
          </h2>
          <p className="mt-1 text-sm text-ink/75">
            We could not load your order history right now. Please try again
            shortly.
          </p>
        </div>
      </div>
    );
  }

  const orders = (data ?? []) as AccountOrderSummary[];

  if (orders.length === 0) {
    return (
      <div className="border border-ink/10 bg-paper px-6 py-14 text-center">
        <Package
          aria-hidden="true"
          className="mx-auto h-10 w-10 text-ink/40"
        />
        <h2 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
          No Orders Yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink/75">
          You have not placed any orders yet. Explore our shop to start building
          your collection.
        </p>
        <div className="mt-6">
          <Link href="/shop" className={getButtonClasses({ variant: "solid" })}>
            Browse Paintings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <article
          key={order.id}
          className="flex flex-col justify-between gap-4 border border-ink/10 bg-paper p-5 sm:flex-row sm:items-center"
        >
          <div>
            <span className="inline-block bg-white px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-widest text-brand">
              {order.status}
            </span>
            <h2 className="mt-2 font-heading text-lg font-bold uppercase tracking-wide text-ink">
              Order #{order.order_number}
            </h2>
            <p className="mt-0.5 text-xs text-ink/65">
              Placed on {new Date(order.created_at).toLocaleDateString("en-IN")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-heading text-xl font-bold text-ink">
              {formatPriceInr(order.total_paise)}
            </p>
            {order.status === "pending" ? (
              <Link
                href={`/checkout/pay/${encodeURIComponent(order.order_number)}`}
                className={getButtonClasses({ variant: "solid", size: "sm" })}
              >
                Complete Payment
              </Link>
            ) : order.status === "paid" ? (
              <Link
                href={`/checkout/success?order=${encodeURIComponent(order.order_number)}`}
                className={getButtonClasses({ variant: "outline", size: "sm" })}
              >
                View Summary
              </Link>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}

export default function AccountOrdersPage() {
  return (
    <>
      <PageBanner
        title="My Orders"
        subtitle="Order history belonging to your signed-in account."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "My Account", href: "/account" },
          { label: "Orders" },
        ]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <AccountOrdersContent />
          </Suspense>
        </div>
      </section>
    </>
  );
}
