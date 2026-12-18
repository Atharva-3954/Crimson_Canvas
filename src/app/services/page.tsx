import type { Metadata } from "next";
import {
  Compass,
  Frame,
  Paintbrush,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SERVICES_LIST } from "@/lib/pages-data";
import type { ServiceIconKey } from "@/types/pages";

export const metadata: Metadata = {
  title: "Services | Crimson Canvas",
  description:
    "Custom canvas commissions, archival framing, curation, and artwork care by Crimson Canvas.",
};

function ServiceIcon({ icon }: { icon: ServiceIconKey }) {
  switch (icon) {
    case "brush":
      return <Paintbrush className="h-7 w-7" aria-hidden="true" />;
    case "frame":
      return <Frame className="h-7 w-7" aria-hidden="true" />;
    case "compass":
      return <Compass className="h-7 w-7" aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className="h-7 w-7" aria-hidden="true" />;
    case "truck":
      return <Truck className="h-7 w-7" aria-hidden="true" />;
    case "shield":
      return <ShieldCheck className="h-7 w-7" aria-hidden="true" />;
  }
}

export default function ServicesPage() {
  return (
    <>
      <PageBanner
        title="Services"
        subtitle="Custom canvas commissions, framing, and careful artwork preparation."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Services" }]}
      />

      <section className="bg-paper py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <SectionHeading
            title="What We Offer"
            subtitle="Custom commissions, archival framing, and studio care."
          />

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES_LIST.map((service) => (
              <article
                key={service.id}
                className="group min-w-0 border border-ink/10 bg-white p-6 text-ink transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white motion-reduce:transition-none sm:p-7"
              >
                <div className="text-brand transition-colors duration-200 group-hover:text-white motion-reduce:transition-none">
                  <ServiceIcon icon={service.icon} />
                </div>

                <h2 className="mt-5 font-heading text-xl font-bold uppercase tracking-wide">
                  {service.title}
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-ink/75 transition-colors duration-200 group-hover:text-white/90 motion-reduce:transition-none">
                  {service.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
