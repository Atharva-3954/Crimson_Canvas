import { Suspense } from "react";
import type { Metadata } from "next";
import { Star } from "lucide-react";
import { AdminComingSoonCard } from "@/components/admin/AdminComingSoonCard";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Collector review moderation coming soon.",
};

async function ReviewsContent() {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

  return (
    <AdminComingSoonCard
      title="Reviews"
      description="Collector review approval and visibility controls will be available here in an upcoming step."
      icon={Star}
    />
  );
}

export default function AdminReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <ReviewsContent />
    </Suspense>
  );
}
