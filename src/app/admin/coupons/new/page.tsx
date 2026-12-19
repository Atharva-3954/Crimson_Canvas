import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminCouponForm } from "@/components/admin/AdminCouponForm";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { createCouponAction } from "@/lib/admin-operations-actions";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Add Coupon",
  description: "Create a new discount coupon for Crimson Canvas.",
};

async function NewCouponContent() {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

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
          <SectionHeading title="Create Coupon" as="h1" />
        </div>
      </div>

      <div className="border border-ink/10 bg-white p-5 sm:p-8">
        <AdminCouponForm mode="create" action={createCouponAction} />
      </div>
    </div>
  );
}

export default function AdminNewCouponPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <NewCouponContent />
    </Suspense>
  );
}
