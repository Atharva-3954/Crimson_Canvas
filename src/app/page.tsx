import { Button } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface ColorSwatch {
  name: string;
  token: string;
  hex: string;
  bgClass: string;
  borderClass?: string;
}

const COLOR_SWATCHES: readonly ColorSwatch[] = [
  {
    name: "Brand Red",
    token: "bg-brand",
    hex: "#e8392f",
    bgClass: "bg-brand",
  },
  {
    name: "Ink",
    token: "bg-ink",
    hex: "#1c1c1c",
    bgClass: "bg-ink",
  },
  {
    name: "Paper",
    token: "bg-paper",
    hex: "#f7f7f7",
    bgClass: "bg-paper",
    borderClass: "border border-ink/15",
  },
  {
    name: "White",
    token: "bg-white",
    hex: "#ffffff",
    bgClass: "bg-white",
    borderClass: "border border-ink/15",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-12">
      <header className="border-b border-ink/15 pb-6">
        <p className="text-xs font-medium uppercase tracking-widest text-brand">
          Temporary Style Guide · Step 1
        </p>
        <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-bold uppercase tracking-wide text-ink">
          Crimson Canvas
        </h1>
        <p className="mt-2 text-sm sm:text-base text-ink/75">
          Base theme tokens, typography, and reusable UI primitives for the
          painting gallery and shop.
        </p>
      </header>

      <section className="space-y-5">
        <SectionHeading
          title="Brand Colors"
          subtitle="Core palette tokens defined in Tailwind CSS."
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {COLOR_SWATCHES.map((swatch) => (
            <div
              key={swatch.name}
              className="rounded border border-ink/10 bg-paper p-3"
            >
              <div
                className={`h-16 w-full rounded-sm ${swatch.bgClass} ${swatch.borderClass ?? ""}`.trim()}
              />
              <p className="mt-3 font-heading text-base font-semibold uppercase text-ink">
                {swatch.name}
              </p>
              <p className="text-xs text-ink/70">{swatch.hex}</p>
              <code className="mt-1 inline-block text-xs text-ink/80">
                {swatch.token}
              </code>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeading
          title="Typography"
          subtitle="Oswald for headings and Inter for body copy."
        />
        <div className="space-y-4 rounded border border-ink/10 bg-paper p-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-ink/60">
              Heading Font · Oswald
            </p>
            <h2 className="mt-1 font-heading text-3xl font-bold uppercase tracking-wide text-ink">
              Original Acrylics &amp; Fine Art Prints
            </h2>
          </div>
          <div className="border-t border-ink/10 pt-4">
            <p className="text-xs uppercase tracking-wider text-ink/60">
              Body Font · Inter
            </p>
            <p className="mt-1 text-base leading-relaxed text-ink/85">
              Crimson Canvas showcases bold contemporary paintings in a clean
              gallery setting. Every work is crafted to pair crisp contrast with
              generous breathing room.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeading
          title="Buttons"
          subtitle="Reusable solid and outline variants."
        />
        <div className="flex flex-wrap items-center gap-4 rounded border border-ink/10 bg-paper p-5">
          <Button variant="solid">Solid Button</Button>
          <Button variant="outline">Outline Button</Button>
          <Button variant="solid" size="sm">
            Small Solid
          </Button>
          <Button variant="outline" disabled>
            Disabled
          </Button>
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeading
          title="Section Heading"
          subtitle="Includes the brand-red left accent bar and optional subtitle."
        />
        <div className="rounded border border-ink/10 bg-paper p-5">
          <SectionHeading title="Featured Collection" />
        </div>
      </section>
    </main>
  );
}
