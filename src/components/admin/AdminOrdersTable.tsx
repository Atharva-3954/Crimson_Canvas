"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import { getButtonClasses } from "@/components/ui/Button";
import { ORDER_STATUS_STYLES, formatAdminDate } from "@/lib/admin-ui";
import { ORDER_STATUS_VALUES } from "@/lib/admin-validation";
import { formatPriceInr } from "@/lib/format";
import type { AdminOrdersPageData } from "@/types/admin";
import type { OrderStatus } from "@/types/database";

interface AdminOrdersTableProps {
  data: AdminOrdersPageData;
}

function buildOrdersUrl(
  query: string,
  status: "all" | OrderStatus,
  page: number
): string {
  const params = new URLSearchParams();
  if (query.trim().length > 0) {
    params.set("q", query.trim());
  }
  if (status !== "all") {
    params.set("status", status);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

/**
 * Searchable, filterable, and paginated admin orders table.
 */
export function AdminOrdersTable({ data }: AdminOrdersTableProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(data.query);
  const [statusInput, setStatusInput] = useState<"all" | OrderStatus>(
    data.statusFilter
  );
  const [syncedKey, setSyncedKey] = useState(
    `${data.query}|${data.statusFilter}`
  );

  const incomingKey = `${data.query}|${data.statusFilter}`;
  if (incomingKey !== syncedKey) {
    setSyncedKey(incomingKey);
    setSearchInput(data.query);
    setStatusInput(data.statusFilter);
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(buildOrdersUrl(searchInput, statusInput, 1));
  };

  const handleStatusChange = (nextStatus: "all" | OrderStatus) => {
    setStatusInput(nextStatus);
    router.push(buildOrdersUrl(searchInput, nextStatus, 1));
  };

  const handleReset = () => {
    setSearchInput("");
    setStatusInput("all");
    router.push("/admin/orders");
  };

  const hasFilters = data.query.length > 0 || data.statusFilter !== "all";

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Filter orders"
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/45"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            maxLength={80}
            placeholder="Search order number or customer email..."
            aria-label="Search by order number or email"
            className="w-full border border-ink/20 bg-white py-2.5 pr-3 pl-9 text-sm text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="orders-status-filter" className="sr-only">
            Filter by order status
          </label>
          <select
            id="orders-status-filter"
            value={statusInput}
            onChange={(event) =>
              handleStatusChange(event.target.value as "all" | OrderStatus)
            }
            className="border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUS_VALUES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className={getButtonClasses({ variant: "outline", size: "sm" })}
          >
            Search
          </button>

          {hasFilters ? (
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer border border-ink/20 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink/75 transition-colors hover:border-brand hover:text-brand"
            >
              Reset
            </button>
          ) : null}
        </div>
      </form>

      <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">
        {data.totalCount === 0
          ? "No orders found"
          : `Showing ${data.items.length} of ${data.totalCount} order${data.totalCount === 1 ? "" : "s"}`}
      </p>

      {data.items.length === 0 ? (
        <div className="border border-ink/10 bg-paper p-8 text-center">
          <p className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
            No matching orders
          </p>
          <p className="mt-2 text-sm text-ink/70">
            {hasFilters
              ? "Try adjusting your search or status filter."
              : "Customer orders will appear here once placed."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-ink/10 bg-white">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-paper font-heading text-xs font-semibold uppercase tracking-wider text-ink/70">
                <th className="px-4 py-3">Order Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {data.items.map((order) => (
                <tr key={order.id} className="hover:bg-paper/60">
                  <td className="px-4 py-3 font-heading font-bold text-ink">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="hover:text-brand"
                    >
                      {order.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{order.customer_name}</p>
                    <p className="text-xs text-ink/60">{order.customer_email}</p>
                  </td>
                  <td className="px-4 py-3 text-ink/75">
                    {formatAdminDate(order.created_at)}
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
                  <td className="px-4 py-3 font-semibold text-ink">
                    {formatPriceInr(order.total_paise)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="inline-flex items-center gap-1.5 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 ? (
        <nav
          aria-label="Orders pagination"
          className="flex items-center justify-between border-t border-ink/10 pt-4"
        >
          <p className="text-xs font-medium text-ink/70">
            Page {data.page} of {data.totalPages}
          </p>

          <div className="flex items-center gap-2">
            {data.page > 1 ? (
              <Link
                href={buildOrdersUrl(
                  data.query,
                  data.statusFilter,
                  data.page - 1
                )}
                className="inline-flex items-center gap-1 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 border border-ink/10 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/35">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </span>
            )}

            {data.page < data.totalPages ? (
              <Link
                href={buildOrdersUrl(
                  data.query,
                  data.statusFilter,
                  data.page + 1
                )}
                className="inline-flex items-center gap-1 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 border border-ink/10 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/35">
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
