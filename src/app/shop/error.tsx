"use client";

import { FriendlyErrorState } from "@/components/ui/FriendlyErrorState";

interface ShopErrorProps {
  reset: () => void;
}

export default function ShopError({ reset }: ShopErrorProps) {
  return (
    <FriendlyErrorState
      title="Unable to Load Shop"
      description="We could not load paintings right now. Please try again in a moment."
      backHref="/shop"
      backLabel="Reload Shop"
      onRetry={reset}
    />
  );
}
