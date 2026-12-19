"use client";

import { FriendlyErrorState } from "@/components/ui/FriendlyErrorState";

interface AdminErrorProps {
  reset: () => void;
}

export default function AdminError({ reset }: AdminErrorProps) {
  return (
    <FriendlyErrorState
      title="Studio Area Temporarily Unavailable"
      description="Could not load this studio management view right now. Please try again."
      backHref="/admin"
      backLabel="Admin Dashboard"
      onRetry={reset}
    />
  );
}
