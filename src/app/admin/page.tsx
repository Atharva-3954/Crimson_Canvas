import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  IndianRupee,
  Mail,
  Package,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { getButtonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminDashboardData } from "@/lib/admin-data";
import { formatPriceInr } from "@/lib/format";
import type { OrderStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Overview of studio revenue, orders, stock, and inquiries.",
};

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  paid: "bg-emerald-100 text-emerald-900",
  processing: "bg-sky-100 text-sky-900",
  shipped: "bg-indigo-100 text-indigo-900",
  delivered: "bg-emerald-100 text-emerald-950",
  cancelled: "bg-ink/10 text-ink/70",
};

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

async function AdminDashboardContent() {
  const result = await getAdminDashboardData();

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

  const stats = result.data;

  const cards = [
    {
      label: "Paid Revenue",
      value: formatPriceInr(stats.paidRevenuePaise),
      hint: "Confirmed & fulfilled orders",
      icon: IndianRupee,
      highlight: false,
    },
    {
      label: "Total Orders",
      value: String(stats.totalOrders),
      hint: "All recorded studio orders",
      icon: ShoppingBag,
      highlight: false,
    },
    {
      label: "Pending Orders",
      value: String(stats.pendingOrders),
      hint: "Awaiting payment completion",
      icon: Clock,
      highlight: stats.pendingOrders > 0,
    },
    {
      label: "Low Stock Paintings",
      value: String(stats.lowStockCount),
      hint: "Active works with 3 or fewer left",
      icon: AlertTriangle,
      highlight: stats.lowStockCount > 0,
    },
    {
      label: "Unread Messages",
      value: String(stats.unreadMessages),
      hint: "New contact inquiries",
      icon: Mail,
      highlight: stats.unreadMessages > 0,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionHeading title="Studio Overview" />
        <Link
          href="/admin/products/new"
          className={`${getButtonClasses({ variant: "solid", size: "sm" })} gap-2`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Painting</span>
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="border border-ink/10 bg-paper p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-heading text-xs font-semibold uppercase tracking-widest text-ink/65">
                  {card.label}
                </p>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                    card.highlight
                      ? "bg-brand text-white"
                      : "bg-white text-ink/80"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-ink">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-ink/60">{card.hint}</p>
            </div>
          );
        })}
      </div>

      {/* Low Stock Watchlist (if any) */}
      {stats.lowStockProducts.length > 0 ? (
        <section className="space-y-3" aria-label="Low stock paintings">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
              Low Stock Watchlist
            </h2>
            <Link
              href="/admin/products"
              className="font-heading text-xs font-semibold uppercase tracking-wider text-brand hover:underline"
            >
              Manage Products
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {stats.lowStockProducts.map((item) => (
              <Link
                key={item.id}
                href={`/admin/products/${item.id}/edit`}
                className="flex items-center justify-between border border-ink/10 bg-white px-4 py-3 transition-colors hover:border-brand"
              >
                <span className="truncate pr-3 font-heading text-sm font-bold text-ink">
                  {item.title}
                </span>
                <span className="shrink-0 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                  {item.stock} left
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Latest 5 Orders */}
      <section className="space-y-3" aria-label="Latest orders">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
            Latest Orders
          </h2>
          <Link
            href="/admin/orders"
            className="font-heading text-xs font-semibold uppercase tracking-wider text-brand hover:underline"
          >
            Orders Section
          </Link>
        </div>

        {stats.latestOrders.length === 0 ? (
          <div className="border border-ink/10 bg-paper p-6 text-center">
            <Package
              className="mx-auto h-8 w-8 text-ink/35"
              aria-hidden="true"
            />
            <p className="mt-2 font-heading text-base font-bold uppercase tracking-wide text-ink">
              No orders yet
            </p>
            <p className="mt-1 text-xs text-ink/65">
              Recent orders will appear here as visitors check out.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-ink/10 bg-white">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-paper font-heading text-xs font-semibold uppercase tracking-wider text-ink/70">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {stats.latestOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-paper/60">
                    <td className="px-4 py-3 font-heading font-bold text-ink">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">
                        {order.customer_name}
                      </p>
                      <p className="text-xs text-ink/60">
                        {order.customer_email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink/75">
                      {formatShortDate(order.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-wider ${
                          ORDER_STATUS_STYLES[order.status]
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink">
                      {formatPriceInr(order.total_paise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-56 bg-paper motion-safe:animate-pulse" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-32 border border-ink/10 bg-paper motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
