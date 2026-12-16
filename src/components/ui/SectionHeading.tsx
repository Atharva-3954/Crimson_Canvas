type HeadingLevel = "h1" | "h2" | "h3";

export interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  as?: HeadingLevel;
  className?: string;
}

/**
 * Section heading paired with a brand-red left accent bar.
 */
export function SectionHeading({
  title,
  subtitle,
  as: Tag = "h2",
  className = "",
}: SectionHeadingProps) {
  return (
    <div className={`flex items-stretch gap-3 ${className}`.trim()}>
      <span aria-hidden="true" className="w-1.5 shrink-0 bg-brand" />
      <div>
        <Tag className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wide text-ink leading-tight">
          {title}
        </Tag>
        {subtitle ? (
          <p className="mt-1 text-sm sm:text-base text-ink/75">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}

