import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { getButtonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface AdminComingSoonCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Consistent placeholder card for upcoming studio admin sections.
 */
export function AdminComingSoonCard({
  title,
  description,
  icon: Icon,
}: AdminComingSoonCardProps) {
  return (
    <div className="space-y-6">
      <SectionHeading title={title} />
      <div className="border border-ink/10 bg-paper p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-brand text-white">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="inline-block bg-white px-2.5 py-1 font-heading text-xs font-semibold uppercase tracking-widest text-brand">
              Coming Soon
            </span>
            <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-ink">
              {title} Management
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/75 sm:text-base">
              {description}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/admin/products"
                className={getButtonClasses({ variant: "solid", size: "sm" })}
              >
                Manage Products
              </Link>
              <Link
                href="/admin"
                className={getButtonClasses({ variant: "outline", size: "sm" })}
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
