import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SITE_CONTACT } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Contact | Crimson Canvas",
  description:
    "Get in touch with Crimson Canvas in Pune for commissions, sizing advice, or artwork inquiries.",
};

export default function ContactPage() {
  return (
    <>
      <PageBanner
        title="Contact Us"
        subtitle="Questions about commissions, sizing, or available paintings."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <SectionHeading
              title="Send an Inquiry"
              subtitle="Tell us about the artwork, wall dimensions, or custom commission you have in mind."
            />
            <ContactForm />
          </div>

          <aside className="min-w-0 space-y-6 lg:col-span-5">
            <SectionHeading
              title="Studio Details"
              subtitle="Reach our studio in Pune or write to us directly."
            />

            <div className="space-y-4 border border-ink/10 bg-paper p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-heading text-xs font-semibold uppercase tracking-wider text-ink">
                    Location
                  </p>
                  <p className="mt-0.5 text-sm text-ink/80">
                    {SITE_CONTACT.location}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-heading text-xs font-semibold uppercase tracking-wider text-ink">
                    Email
                  </p>
                  <p className="mt-0.5 break-all text-sm text-ink/80">
                    {SITE_CONTACT.email}
                  </p>
                </div>
              </div>

              {SITE_CONTACT.phone ? (
                <div className="flex items-start gap-3">
                  <Phone
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-heading text-xs font-semibold uppercase tracking-wider text-ink">
                      Phone
                    </p>
                    <p className="mt-0.5 text-sm text-ink/80">
                      {SITE_CONTACT.phone}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="w-full overflow-hidden border border-ink/10 bg-paper">
              <iframe
                title="Map of Pune, Maharashtra, India"
                src="https://www.google.com/maps?q=Pune,Maharashtra,India&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-72 w-full border-0 sm:h-80"
              />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
