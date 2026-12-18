import type { MessageStatus, OrderStatus } from "@/types/database";

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  paid: "bg-emerald-100 text-emerald-900",
  processing: "bg-sky-100 text-sky-900",
  shipped: "bg-indigo-100 text-indigo-900",
  delivered: "bg-emerald-100 text-emerald-950",
  cancelled: "bg-ink/10 text-ink/70",
};

export const MESSAGE_STATUS_STYLES: Record<MessageStatus, string> = {
  new: "bg-brand/10 text-brand",
  read: "bg-ink/10 text-ink/80",
  replied: "bg-emerald-100 text-emerald-900",
  archived: "bg-ink/5 text-ink/55",
};

/**
 * Formats an ISO date string into a clean Indian display date.
 */
export function formatAdminDate(isoDate: string | null): string {
  if (!isoDate) {
    return "—";
  }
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

/**
 * Formats an ISO date string with time for detail inspection panels.
 */
export function formatAdminDateTime(isoDate: string | null): string {
  if (!isoDate) {
    return "—";
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}
