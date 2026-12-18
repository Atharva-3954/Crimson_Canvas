import type { Metadata } from "next";
import Image from "next/image";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TEAM_MEMBERS } from "@/lib/pages-data";

export const metadata: Metadata = {
  title: "Team | Crimson Canvas",
  description:
    "Meet the artists, curators, framers, and advisors behind Crimson Canvas.",
};

export default function TeamPage() {
  return (
    <>
      <PageBanner
        title="Our Team"
        subtitle="The studio artists, curators, and framers behind Crimson Canvas."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pages" },
          { label: "Team" },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <SectionHeading
            title="Studio Roles"
            subtitle="Meet the people crafting, framing, and curating every collection."
          />

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_MEMBERS.map((member) => (
              <article
                key={member.id}
                className="flex min-w-0 flex-col justify-between border border-ink/10 bg-paper p-6 text-center transition-colors duration-200 hover:border-brand motion-reduce:transition-none"
              >
                <div>
                  <div className="relative mx-auto h-28 w-28 overflow-hidden rounded-full border-2 border-brand/30 bg-white">
                    <Image
                      src={member.imageSrc}
                      alt={member.imageAlt}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </div>

                  <h2 className="mt-5 font-heading text-xl font-bold uppercase tracking-wide text-ink">
                    {member.name}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-brand">
                    {member.role}
                  </p>
                </div>

                <ul
                  aria-label={`${member.name} social links`}
                  className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-t border-ink/10 pt-4 text-xs uppercase tracking-wider text-ink/70"
                >
                  {member.socials.map((social) => (
                    <li key={social.label}>
                      <a
                        href={social.href}
                        className="transition-colors hover:text-brand motion-reduce:transition-none"
                      >
                        {social.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
