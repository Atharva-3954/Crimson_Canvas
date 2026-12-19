import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminProductForm } from "@/components/admin/AdminProductForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { createProductAction } from "@/lib/admin-products-actions";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Add Painting",
  description: "Add a new painting to the Crimson Canvas shop catalog.",
};

async function NewProductContent() {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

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
          <SectionHeading title="Add New Painting" as="h1" />
        </div>
      </div>

      <div className="border border-ink/10 bg-white p-5 sm:p-8">
        <AdminProductForm mode="create" action={createProductAction} />
      </div>
    </div>
  );
}

export default function AdminNewProductPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <NewProductContent />
    </Suspense>
  );
}
