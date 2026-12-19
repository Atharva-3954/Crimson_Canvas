import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminProductForm } from "@/components/admin/AdminProductForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminProductById } from "@/lib/admin-data";
import { updateProductAction } from "@/lib/admin-products-actions";

export const metadata: Metadata = {
  title: "Edit Painting",
  description: "Update painting details, pricing, stock, or artwork image.",
};

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

async function EditProductContent({ params }: EditProductPageProps) {
  const { id } = await params;
  const result = await getAdminProductById(id);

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

  if (!result.data) {
    notFound();
  }

  const boundUpdateAction = updateProductAction.bind(null, result.data.id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/70 hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Products</span>
        </Link>
        <div className="mt-3">
          <SectionHeading title="Edit Painting" as="h1" />
        </div>
      </div>

      <div className="border border-ink/10 bg-white p-5 sm:p-8">
        <AdminProductForm
          mode="edit"
          initialProduct={result.data}
          action={boundUpdateAction}
        />
      </div>
    </div>
  );
}

export default function AdminEditProductPage({ params }: EditProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <EditProductContent params={params} />
    </Suspense>
  );
}
