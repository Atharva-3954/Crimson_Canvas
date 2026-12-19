import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: {
    default: "Studio Admin | Crimson Canvas",
    template: "%s | Studio Admin | Crimson Canvas",
  },
  description: "Crimson Canvas studio administration area.",
  robots: { index: false, follow: false },
};

async function AdminLayoutGate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>;
}

function AdminLayoutSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="h-96 border border-ink/10 bg-paper motion-safe:animate-pulse" />
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLayoutSkeleton />}>
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}
