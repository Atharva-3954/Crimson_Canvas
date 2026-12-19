import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminMessagesPanel } from "@/components/admin/AdminMessagesPanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminMessagesPageData } from "@/lib/admin-data";
import { parseAdminMessagesQuery } from "@/lib/admin-validation";

export const metadata: Metadata = {
  title: "Messages",
  description: "Read visitor inquiries and track studio replies.",
};

interface AdminMessagesPageProps {
  searchParams: Promise<{
    status?: string | string[];
    page?: string | string[];
    id?: string | string[];
  }>;
}

async function AdminMessagesContent({ searchParams }: AdminMessagesPageProps) {
  const params = await searchParams;
  const { statusFilter, page, selectedId } = parseAdminMessagesQuery(params);

  const result = await getAdminMessagesPageData({
    statusFilter,
    page,
    selectedId,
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
      <SectionHeading title="Studio Inbox" as="h1" />
      <AdminMessagesPanel data={result.data} />
    </div>
  );
}

function AdminMessagesFallback() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-56 bg-paper motion-safe:animate-pulse" />
      <div className="h-80 w-full border border-ink/10 bg-paper motion-safe:animate-pulse" />
    </div>
  );
}

export default function AdminMessagesPage({
  searchParams,
}: AdminMessagesPageProps) {
  return (
    <Suspense fallback={<AdminMessagesFallback />}>
      <AdminMessagesContent searchParams={searchParams} />
    </Suspense>
  );
}
