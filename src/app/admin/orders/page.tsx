import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminOrdersTable } from "@/components/admin/AdminOrdersTable";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminOrdersPageData } from "@/lib/admin-data";
import { parseAdminOrdersQuery } from "@/lib/admin-validation";

export const metadata: Metadata = {
  title: "Orders",
  description: "View, filter, and manage studio customer orders.",
};

interface AdminOrdersPageProps {
  searchParams: Promise<{
    q?: string | string[];
    status?: string | string[];
    page?: string | string[];
  }>;
}

async function AdminOrdersContent({ searchParams }: AdminOrdersPageProps) {
  const params = await searchParams;
  const { query, statusFilter, page } = parseAdminOrdersQuery(params);

  const result = await getAdminOrdersPageData({
    query,
    statusFilter,
    page,
  });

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
      <SectionHeading title="Studio Orders" as="h1" />
      <AdminOrdersTable data={result.data} />
    </div>
  );
}

function AdminOrdersFallback() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-56 bg-paper motion-safe:animate-pulse" />
      <div className="h-12 w-full bg-paper motion-safe:animate-pulse" />
      <div className="h-80 w-full border border-ink/10 bg-paper motion-safe:animate-pulse" />
    </div>
  );
}

export default function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  return (
    <Suspense fallback={<AdminOrdersFallback />}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
