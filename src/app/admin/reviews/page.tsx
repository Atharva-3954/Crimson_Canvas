import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminReviewsList } from "@/components/admin/AdminReviewsList";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminReviewsPageData } from "@/lib/admin-data";
import { parseAdminReviewsQuery } from "@/lib/admin-validation";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Approve, hide, or delete collector reviews.",
};

interface AdminReviewsPageProps {
  searchParams: Promise<{
    filter?: string | string[];
  }>;
}

async function AdminReviewsContent({ searchParams }: AdminReviewsPageProps) {
  const params = await searchParams;
  const { filter } = parseAdminReviewsQuery(params);

  const result = await getAdminReviewsPageData({ filter });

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

  return (
    <div className="space-y-6">
      <SectionHeading title="Collector Reviews" as="h1" />
      <AdminReviewsList data={result.data} />
    </div>
  );
}

export default function AdminReviewsPage({
  searchParams,
}: AdminReviewsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-80 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <AdminReviewsContent searchParams={searchParams} />
    </Suspense>
  );
}
