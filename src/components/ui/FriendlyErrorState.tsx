"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button, getButtonClasses } from "@/components/ui/Button";

interface FriendlyErrorStateProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  onRetry: () => void;
}

/**
 * Reusable calm error view with zero technical error details or digests.
 */
export function FriendlyErrorState({
  title = "Something Went Wrong",
  description = "We ran into a temporary issue loading this page. Please try again.",
  backHref = "/",
  backLabel = "Back to Home",
  onRetry,
}: FriendlyErrorStateProps) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div
        role="alert"
        className="border-l-4 border-brand bg-paper p-6 sm:p-10"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-6 w-6 shrink-0 text-brand"
          />
          <div>
            <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-ink">
              {title}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink/80 sm:text-base">
              {description}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={onRetry} className="gap-2">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try again</span>
              </Button>
              <Link
                href={backHref}
                className={getButtonClasses({ variant: "outline" })}
              >
                {backLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
