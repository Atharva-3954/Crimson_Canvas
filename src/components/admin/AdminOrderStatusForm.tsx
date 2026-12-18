"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { updateOrderStatusAction } from "@/lib/admin-operations-actions";
import { ORDER_STATUS_STYLES } from "@/lib/admin-ui";
import { getAllowedOrderTransitions } from "@/lib/admin-validation";
import type { OrderStatus } from "@/types/database";

interface AdminOrderStatusFormProps {
  orderId: string;
  currentStatus: OrderStatus;
}

/**
 * Controlled fulfilment status updater enforcing valid state transitions.
 */
export function AdminOrderStatusForm({
  orderId,
  currentStatus,
}: AdminOrderStatusFormProps) {
  const router = useRouter();
  const allowedNext = getAllowedOrderTransitions(currentStatus);

  const [selectedNext, setSelectedNext] = useState<OrderStatus | "">(
    allowedNext[0] ?? ""
  );
  const [syncedStatus, setSyncedStatus] = useState<OrderStatus>(currentStatus);
  if (currentStatus !== syncedStatus) {
    setSyncedStatus(currentStatus);
    setSelectedNext(allowedNext[0] ?? "");
  }

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedNext) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const result = await updateOrderStatusAction(
        orderId,
        currentStatus,
        selectedNext
      );
      if (result.status === "success") {
        setFeedback({
          type: "success",
          text: result.message ?? "Order status updated.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: result.message ?? "Could not update order status.",
        });
      }
    });
  };

  return (
    <div className="border border-ink/10 bg-paper p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-heading text-xs font-semibold uppercase tracking-widest text-ink/60">
            Fulfilment Status
          </p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span
              className={`inline-block px-3 py-1 font-heading text-xs font-bold uppercase tracking-wider ${
                ORDER_STATUS_STYLES[currentStatus]
              }`}
            >
              {currentStatus}
            </span>
          </div>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-start gap-2.5 border-l-4 p-3.5 text-sm ${
            feedback.type === "error"
              ? "border-brand bg-white text-ink"
              : "border-emerald-600 bg-emerald-50 text-emerald-950"
          }`}
        >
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
          <p className="font-medium">{feedback.text}</p>
        </div>
      ) : null}

      {allowedNext.length === 0 ? (
        <div className="mt-4 flex items-start gap-2.5 border border-ink/10 bg-white p-3.5 text-xs text-ink/75">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink/55" aria-hidden="true" />
          <p>
            {currentStatus === "pending"
              ? "Pending orders remain locked and cannot be cancelled or marked paid manually."
              : `Orders marked as "${currentStatus}" cannot transition further.`}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="next-order-status"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
              >
                Next Fulfilment Step
              </label>
              <select
                id="next-order-status"
                value={selectedNext}
                onChange={(event) =>
                  setSelectedNext(event.target.value as OrderStatus)
                }
                disabled={isPending}
                className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none disabled:opacity-50"
              >
                {allowedNext.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption.charAt(0).toUpperCase() +
                      statusOption.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" disabled={isPending || !selectedNext} size="sm">
              {isPending ? "Updating..." : "Update Status"}
            </Button>
          </div>

          <div className="flex items-start gap-2 text-xs text-ink/70">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              aria-hidden="true"
            />
            <p>Cancelling does not refund or restock automatically.</p>
          </div>
        </form>
      )}
    </div>
  );
}
