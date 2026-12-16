import { BrandMark } from "@/components/layout/BrandMark";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 py-16"
    >
      <BrandMark className="h-12 w-12 motion-safe:animate-pulse" />
      <p className="font-heading text-sm uppercase tracking-widest text-ink/70">
        Loading Crimson Canvas...
      </p>
    </div>
  );
}

