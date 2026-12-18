"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
} from "lucide-react";
import { updateMessageStatusAction } from "@/lib/admin-operations-actions";
import {
  MESSAGE_STATUS_STYLES,
  formatAdminDate,
  formatAdminDateTime,
} from "@/lib/admin-ui";
import { MESSAGE_STATUS_VALUES } from "@/lib/admin-validation";
import type { AdminMessagesPageData } from "@/types/admin";
import type { MessageStatus } from "@/types/database";

interface AdminMessagesPanelProps {
  data: AdminMessagesPageData;
}

function buildMessagesUrl({
  statusFilter,
  page,
  id,
}: {
  statusFilter: "all" | MessageStatus;
  page: number;
  id?: string;
}): string {
  const params = new URLSearchParams();
  if (statusFilter !== "all") {
    params.set("status", statusFilter);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  if (id) {
    params.set("id", id);
  }
  const qs = params.toString();
  return qs ? `/admin/messages?${qs}` : "/admin/messages";
}

/**
 * Contact inquiries inbox with read-only viewing and status updates (no delete).
 */
export function AdminMessagesPanel({ data }: AdminMessagesPanelProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const selected = data.selectedMessage;

  const handleStatusUpdate = (
    messageId: string,
    nextStatus: Extract<MessageStatus, "read" | "replied">
  ) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateMessageStatusAction(messageId, nextStatus);
      if (result.status === "success") {
        setFeedback({
          type: "success",
          text: result.message ?? "Message updated.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: result.message ?? "Unable to update message.",
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/messages"
          className={`border px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider transition-colors ${
            data.statusFilter === "all"
              ? "border-brand bg-brand text-white"
              : "border-ink/20 bg-white text-ink/80 hover:border-brand hover:text-brand"
          }`}
        >
          All
        </Link>
        {MESSAGE_STATUS_VALUES.map((statusOption) => (
          <Link
            key={statusOption}
            href={buildMessagesUrl({
              statusFilter: statusOption,
              page: 1,
            })}
            className={`border px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider transition-colors ${
              data.statusFilter === statusOption
                ? "border-brand bg-brand text-white"
                : "border-ink/20 bg-white text-ink/80 hover:border-brand hover:text-brand"
            }`}
          >
            {statusOption}
          </Link>
        ))}
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 border-l-4 p-4 text-sm ${
            feedback.type === "error"
              ? "border-brand bg-paper text-ink"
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

      {data.items.length === 0 && !selected ? (
        <div className="border border-ink/10 bg-paper p-10 text-center">
          <Mail className="mx-auto h-9 w-9 text-ink/35" aria-hidden="true" />
          <p className="mt-3 font-heading text-lg font-bold uppercase tracking-wide text-ink">
            No messages yet
          </p>
          <p className="mt-1 text-sm text-ink/70">
            Inquiries submitted through the contact page will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inquiry List */}
          <div className="space-y-3 lg:col-span-5">
            <div className="divide-y divide-ink/10 border border-ink/10 bg-white">
              {data.items.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <Link
                    key={item.id}
                    href={buildMessagesUrl({
                      statusFilter: data.statusFilter,
                      page: data.page,
                      id: item.id,
                    })}
                    className={`block border-l-4 p-4 transition-colors ${
                      isSelected
                        ? "border-brand bg-paper"
                        : "border-transparent hover:bg-paper/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-heading text-sm font-bold text-ink">
                        {item.name}
                      </p>
                      <span
                        className={`shrink-0 px-2 py-0.5 font-heading text-[11px] font-semibold uppercase tracking-wider ${
                          MESSAGE_STATUS_STYLES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-ink/85">
                      {item.subject}
                    </p>
                    <p className="mt-1 text-xs text-ink/55">
                      {formatAdminDate(item.created_at)}
                    </p>
                  </Link>
                );
              })}
            </div>

            {data.totalPages > 1 ? (
              <nav
                aria-label="Messages pagination"
                className="flex items-center justify-between pt-2"
              >
                <span className="text-xs text-ink/70">
                  Page {data.page} of {data.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  {data.page > 1 ? (
                    <Link
                      href={buildMessagesUrl({
                        statusFilter: data.statusFilter,
                        page: data.page - 1,
                      })}
                      className="inline-flex items-center gap-1 border border-ink/20 px-2.5 py-1 text-xs font-semibold uppercase text-ink hover:border-brand hover:text-brand"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </Link>
                  ) : null}
                  {data.page < data.totalPages ? (
                    <Link
                      href={buildMessagesUrl({
                        statusFilter: data.statusFilter,
                        page: data.page + 1,
                      })}
                      className="inline-flex items-center gap-1 border border-ink/20 px-2.5 py-1 text-xs font-semibold uppercase text-ink hover:border-brand hover:text-brand"
                    >
                      <span>Next</span>
                      <ChevronRight
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </Link>
                  ) : null}
                </div>
              </nav>
            ) : null}
          </div>

          {/* Reader Detail Panel */}
          <div className="lg:col-span-7">
            {selected ? (
              <div className="border border-ink/10 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/10 pb-4">
                  <div className="min-w-0">
                    <span
                      className={`inline-block px-2.5 py-0.5 font-heading text-xs font-semibold uppercase tracking-wider ${
                        MESSAGE_STATUS_STYLES[selected.status]
                      }`}
                    >
                      {selected.status}
                    </span>
                    <h2 className="mt-2 font-heading text-xl font-bold text-ink">
                      {selected.subject}
                    </h2>
                    <p className="mt-1 text-xs text-ink/60">
                      Received {formatAdminDateTime(selected.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={
                        isPending ||
                        selected.status === "read" ||
                        selected.status === "replied"
                      }
                      onClick={() => handleStatusUpdate(selected.id, "read")}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-ink/20 bg-white px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Read</span>
                    </button>
                    <button
                      type="button"
                      disabled={isPending || selected.status === "replied"}
                      onClick={() => handleStatusUpdate(selected.id, "replied")}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-brand bg-brand px-3 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-ink hover:bg-ink disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Replied</span>
                    </button>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 border-b border-ink/10 pb-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/60">
                      Sender
                    </dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {selected.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/60">
                      Email
                    </dt>
                    <dd className="mt-0.5 break-all text-ink/85">
                      {selected.email}
                    </dd>
                  </div>
                  {selected.phone ? (
                    <div className="sm:col-span-2">
                      <dt className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/60">
                        Phone
                      </dt>
                      <dd className="mt-0.5 inline-flex items-center gap-1.5 text-ink/85">
                        <Phone
                          className="h-3.5 w-3.5 text-ink/50"
                          aria-hidden="true"
                        />
                        <span>{selected.phone}</span>
                      </dd>
                    </div>
                  ) : null}
                </dl>

                <div className="mt-4">
                  <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/60">
                    Message
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">
                    {selected.message}
                  </p>
                </div>
              </div>
            ) : (
              <div className="border border-ink/10 bg-paper p-8 text-center text-sm text-ink/70">
                Select an inquiry from the list to read its message details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
