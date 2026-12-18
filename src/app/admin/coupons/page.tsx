import { Suspense } from "react";
import type { Metadata } from "next";
import { Tag } from "lucide-react";
import { AdminComingSoonCard } from "@/components/admin/AdminComingSoonCard";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Coupons",
  description: "Discount coupon management coming soon.",
};

async function CouponsContent() {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

  return (
    <AdminComingSoonCard
      title="Coupons"
      description="Promotional code creation, expiry dates, and redemption tracking will be managed here in the next admin step."
      icon={Tag}
    />
  );
}

export default function AdminCouponsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <CouponsContent />
    </Suspense>
  );
}
