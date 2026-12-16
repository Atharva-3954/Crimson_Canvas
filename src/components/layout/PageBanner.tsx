import Link from "next/link";
import type { BreadcrumbItem } from "@/types/navigation";

interface PageBannerProps {
  title: string;
  subtitle?: string;
  breadcrumbs: readonly BreadcrumbItem[];
}

/**
 * Reusable subpage banner displaying a title, red accent bar, and breadcrumb trail.
 */
export function PageBanner({ title, subtitle, breadcrumbs }: PageBannerProps) {
  return (
    <section className="border-b border-white/10 bg-ink text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-white/65">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <li key={crumb.label} className="inline-flex items-center gap-2">
                  {index > 0 ? <span aria-hidden="true">/</span> : null}
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="transition-colors hover:text-brand"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className={isLast ? "text-brand" : undefined}
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="flex items-stretch gap-3">
          <span aria-hidden="true" className="w-1.5 shrink-0 bg-brand" />
          <div>
            <h1 className="font-heading text-3xl font-bold uppercase tracking-wide sm:text-4xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

