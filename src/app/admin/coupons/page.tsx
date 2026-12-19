import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminCouponsTable } from "@/components/admin/AdminCouponsTable";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminCouponsPageData } from "@/lib/admin-data";

export const metadata: Metadata = {
  title: "Coupons",
  description: "Create, edit, and manage studio discount codes.",
};

interface AdminCouponsPageProps {
  searchParams: Promise<{
    saved?: string | string[];
  }>;
}

async function AdminCouponsContent({ searchParams }: AdminCouponsPageProps) {
  const params = await searchParams;
  const rawSaved = Array.isArray(params.saved) ? params.saved[0] : params.saved;
  const result = await getAdminCouponsPageData();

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
      <SectionHeading title="Discount Coupons" as="h1" />
      <AdminCouponsTable
        items={result.data.items}
        savedBanner={typeof rawSaved === "string" ? rawSaved : undefined}
      />
    </div>
  );
}

export default function AdminCouponsPage({
  searchParams,
}: AdminCouponsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-80 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <AdminCouponsContent searchParams={searchParams} />
    </Suspense>
  );
}
