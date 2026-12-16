import Link from "next/link";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { BreadcrumbItem } from "@/types/navigation";

interface PlaceholderPageProps {
  title: string;
  subtitle: string;
  breadcrumbs: readonly BreadcrumbItem[];
  description: string;
}

/**
 * Shared placeholder layout for routes not yet implemented.
 */
export function PlaceholderPage({
  title,
  subtitle,
  breadcrumbs,
  description,
}: PlaceholderPageProps) {
  return (
    <>
      <PageBanner title={title} subtitle={subtitle} breadcrumbs={breadcrumbs} />
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded border border-ink/10 bg-paper p-6 sm:p-10">
          <SectionHeading title={`${title} Coming Soon`} />
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-base">
            {description}
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center border border-brand bg-brand px-6 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white transition-colors hover:border-ink hover:bg-ink"
            >
              Return Home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

