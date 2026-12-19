import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminProductsTable } from "@/components/admin/AdminProductsTable";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminProductsPageData } from "@/lib/admin-data";
import { parseAdminProductsQuery } from "@/lib/admin-validation";

export const metadata: Metadata = {
  title: "Products",
  description: "Manage paintings, pricing, stock, and catalog visibility.",
};

interface AdminProductsPageProps {
  searchParams: Promise<{
    q?: string | string[];
    page?: string | string[];
    saved?: string | string[];
  }>;
}

async function AdminProductsContent({
  searchParams,
}: AdminProductsPageProps) {
  const params = await searchParams;
  const { query, page } = parseAdminProductsQuery(params);
  const rawSaved = Array.isArray(params.saved) ? params.saved[0] : params.saved;

  const result = await getAdminProductsPageData({ query, page });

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
      <SectionHeading title="Paintings Catalog" as="h1" />
      <AdminProductsTable
        data={result.data}
        savedBanner={typeof rawSaved === "string" ? rawSaved : undefined}
      />
    </div>
  );
}

function AdminProductsFallback() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-56 bg-paper motion-safe:animate-pulse" />
      <div className="h-12 w-full bg-paper motion-safe:animate-pulse" />
      <div className="h-80 w-full border border-ink/10 bg-paper motion-safe:animate-pulse" />
    </div>
  );
}

export default function AdminProductsPage({
  searchParams,
}: AdminProductsPageProps) {
  return (
    <Suspense fallback={<AdminProductsFallback />}>
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}
