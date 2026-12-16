interface BrandMarkProps {
  className?: string;
}

/**
 * Custom geometric red diamond mark for Crimson Canvas.
 */
export function BrandMark({ className = "h-6 w-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <polygon points="16,2 30,16 16,30 2,16" fill="#e8392f" />
      <polygon
        points="16,8 24,16 16,24 8,16"
        stroke="#ffffff"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
    </svg>
  );
}

