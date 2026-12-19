"use client";

import { FriendlyErrorState } from "@/components/ui/FriendlyErrorState";

interface RootErrorProps {
  reset: () => void;
}

export default function RootError({ reset }: RootErrorProps) {
  return <FriendlyErrorState onRetry={reset} />;
}
