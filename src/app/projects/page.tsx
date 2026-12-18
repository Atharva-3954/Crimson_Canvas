import type { Metadata } from "next";
import Image from "next/image";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PROJECTS_LIST } from "@/lib/pages-data";

export const metadata: Metadata = {
  title: "Projects | Crimson Canvas",
  description:
    "Explore curated painting series, commissions, and multi-panel studio projects by Crimson Canvas.",
};

export default function ProjectsPage() {
  return (
    <>
      <PageBanner
        title="Projects"
        subtitle="Selected studio commissions, series, and multi-panel works."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pages" },
          { label: "Projects" },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <SectionHeading
            title="Curated Studio Series"
            subtitle="Selected diptychs, wildlife studies, and landscape commissions."
          />

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {PROJECTS_LIST.map((project) => (
              <article
                key={project.id}
                className="group min-w-0 overflow-hidden border border-ink/10 bg-paper transition-colors duration-200 hover:border-brand motion-reduce:transition-none"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-ink/5">
                  <Image
                    src={project.imageSrc}
                    alt={project.imageAlt}
                    fill
                    sizes="(max-width: 767px) 100vw, 560px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>
                <div className="border-t border-ink/10 bg-white p-5 transition-colors duration-200 group-hover:bg-paper motion-reduce:transition-none">
                  <p className="font-heading text-xs font-medium uppercase tracking-widest text-brand">
                    {project.category}
                  </p>
                  <h2 className="mt-1 font-heading text-xl font-bold uppercase tracking-wide text-ink">
                    {project.title}
                  </h2>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
