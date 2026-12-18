"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { getButtonClasses } from "@/components/ui/Button";
import {
  deactivateCouponAction,
  deleteCouponAction,
} from "@/lib/admin-operations-actions";
import { formatAdminDate } from "@/lib/admin-ui";
import { formatPriceInr } from "@/lib/format";
import type { CouponRow } from "@/types/database";

interface AdminCouponsTableProps {
  items: CouponRow[];
  savedBanner?: string;
}

/**
 * Studio coupons management table with safe delete vs deactivate controls.
 */
export function AdminCouponsTable({
  items,
  savedBanner,
}: AdminCouponsTableProps) {
  const router = useRouter();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(
    savedBanner === "created"
      ? { type: "success", text: "New coupon created." }
      : savedBanner === "updated"
        ? { type: "success", text: "Coupon changes saved." }
        : null
  );
  const [isPending, startTransition] = useTransition();

  const handleConfirmAction = (coupon: CouponRow) => {
    setFeedback(null);
    startTransition(async () => {
      const result =
        coupon.used_count > 0
          ? await deactivateCouponAction(coupon.id)
          : await deleteCouponAction(coupon.id);

      if (result.status === "success") {
        setConfirmingId(null);
        setFeedback({
          type: "success",
          text: result.message ?? "Coupon updated.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: result.message ?? "Unable to update coupon.",
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 border-l-4 p-4 ${
            feedback.type === "error"
              ? "border-brand bg-paper text-ink"
              : "border-emerald-600 bg-emerald-50 text-emerald-950"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            )}
            <p className="text-sm font-medium">{feedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notice"
            className="cursor-pointer p-1 text-ink/60 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">
          {items.length} coupon{items.length === 1 ? "" : "s"} configured
        </p>

        <Link
          href="/admin/coupons/new"
          className={`${getButtonClasses({ variant: "solid", size: "sm" })} gap-2`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Coupon</span>
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="border border-ink/10 bg-paper p-8 text-center">
          <p className="font-heading text-lg font-bold uppercase tracking-wide text-ink">
            No coupons yet
          </p>
          <p className="mt-2 text-sm text-ink/70">
            Create your first promotional code for studio orders.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-ink/10 bg-white">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-paper font-heading text-xs font-semibold uppercase tracking-wider text-ink/70">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Min Order</th>
                <th className="px-4 py-3">Redemptions</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {items.map((coupon) => {
                const isConfirming = confirmingId === coupon.id;
                const isUsed = coupon.used_count > 0;

                return (
                  <tr key={coupon.id} className="align-middle hover:bg-paper/60">
                    <td className="px-4 py-3 font-heading text-base font-bold tracking-wider text-ink">
                      {coupon.code}
                    </td>

                    <td className="px-4 py-3 font-medium text-ink">
                      {coupon.discount_type === "percent"
                        ? `${coupon.discount_value}% off`
                        : `${formatPriceInr(coupon.discount_value)} off`}
                    </td>

                    <td className="px-4 py-3 text-ink/80">
                      {coupon.min_order_paise > 0
                        ? formatPriceInr(coupon.min_order_paise)
                        : "None"}
                    </td>

                    <td className="px-4 py-3 text-ink/80">
                      {coupon.used_count} /{" "}
                      {coupon.max_uses === null ? "Unlimited" : coupon.max_uses}
                    </td>

                    <td className="px-4 py-3 text-ink/75">
                      {coupon.expires_at
                        ? formatAdminDate(coupon.expires_at)
                        : "No expiry"}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-wider ${
                          coupon.is_active
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-ink/10 text-ink/65"
                        }`}
                      >
                        {coupon.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex flex-col items-end gap-2 bg-paper p-2.5 text-left">
                          <p className="text-xs font-medium text-ink">
                            {isUsed
                              ? "Used coupon: deactivate instead?"
                              : "Delete this unused coupon?"}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleConfirmAction(coupon)}
                              className="cursor-pointer bg-brand px-2.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-white hover:bg-ink disabled:opacity-50"
                            >
                              {isPending ? "Saving..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => setConfirmingId(null)}
                              className="cursor-pointer border border-ink/20 bg-white px-2.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/coupons/${coupon.id}/edit`}
                            className="inline-flex items-center gap-1 border border-ink/20 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>

                          {isUsed ? (
                            coupon.is_active ? (
                              <button
                                type="button"
                                onClick={() => setConfirmingId(coupon.id)}
                                className="inline-flex cursor-pointer items-center gap-1 border border-brand/30 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white"
                              >
                                <Ban
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Deactivate</span>
                              </button>
                            ) : null
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmingId(coupon.id)}
                              className="inline-flex cursor-pointer items-center gap-1 border border-brand/30 px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
