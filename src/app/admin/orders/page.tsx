import { Suspense } from "react";
import type { Metadata } from "next";
import { Package } from "lucide-react";
import { AdminComingSoonCard } from "@/components/admin/AdminComingSoonCard";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Orders",
  description: "Studio order fulfillment tools coming soon.",
};

async function OrdersContent() {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

  return (
    <AdminComingSoonCard
      title="Orders"
      description="Order status updates, shipping tracking notes, and fulfillment workflows will be managed here in the next admin step."
      icon={Package}
    />
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
