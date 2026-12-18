import { Suspense } from "react";
import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { AdminComingSoonCard } from "@/components/admin/AdminComingSoonCard";
import { AdminDeniedCard } from "@/components/admin/AdminDeniedCard";
import { requireAdminOrNull } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Messages",
  description: "Studio contact inquiry inbox coming soon.",
};

async function MessagesContent() {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return <AdminDeniedCard />;
  }

  return (
    <AdminComingSoonCard
      title="Messages"
      description="Incoming studio commission requests and visitor contact messages will appear here once the live inbox is connected."
      icon={Mail}
    />
  );
}

export default function AdminMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-56 border border-ink/10 bg-paper motion-safe:animate-pulse" />
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
