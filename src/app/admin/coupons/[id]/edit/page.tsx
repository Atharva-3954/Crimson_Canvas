import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminCouponForm } from "@/components/admin/AdminCouponForm";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getAdminCouponById } from "@/lib/admin-data";
import { updateCouponAction } from "@/lib/admin-operations-actions";

export const metadata: Metadata = {
  title: "Edit Coupon",
  description: "Update coupon code rules, usage limits, or active status.",
};

interface EditCouponPageProps {
  params: Promise<{ id: string }>;
}

async function EditCouponContent({ params }: EditCouponPageProps) {
  const { id } = await params;
  const result = await getAdminCouponById(id);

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

  const boundUpdateAction = updateCouponAction.bind(null, result.data.id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/coupons"
          className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink/70 hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Coupons</span>
        </Link>
        <div className="mt-3">
          <SectionHeading title={`Edit Coupon · ${result.data.code}`} as="h1" />
        </div>
      </div>

      <div className="border border-ink/10 bg-white p-5 sm:p-8">
        <AdminCouponForm
          mode="edit"
          initialCoupon={result.data}
          action={boundUpdateAction}
        />
      </div>
    </div>
  );
}

export default function AdminEditCouponPage({ params }: EditCouponPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <EditCouponContent params={params} />
    </Suspense>
  );
}
