import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageBanner } from "@/components/layout/PageBanner";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FOOTER_CONTACT } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Contact | Crimson Canvas",
};

export default function ContactPage() {
  return (
    <>
      <PageBanner
        title="Contact Us"
        subtitle="Questions about commissions, sizing, or this portfolio demo."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <SectionHeading
              title="Send an Inquiry"
              subtitle="Preview layout only — submitting shows a demo notice and does not send emails."
            />
            <ContactForm />
          </div>

          <aside className="min-w-0 space-y-6 lg:col-span-5">
            <SectionHeading
              title="Studio Details"
              subtitle="Placeholder contact details for demonstration."
            />

            <div className="space-y-4 border border-ink/10 bg-paper p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-heading text-xs font-semibold uppercase tracking-wider text-ink">
                    Demo Address
                  </p>
                  <p className="mt-0.5 text-sm text-ink/80">
                    {FOOTER_CONTACT.address}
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
                    Demo Email
                  </p>
                  <p className="mt-0.5 break-all text-sm text-ink/80">
                    {FOOTER_CONTACT.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-heading text-xs font-semibold uppercase tracking-wider text-ink">
                    Demo Phone
                  </p>
                  <p className="mt-0.5 text-sm text-ink/80">
                    {FOOTER_CONTACT.phone}
                  </p>
                </div>
              </div>
            </div>

            <div className="w-full overflow-hidden border border-ink/10 bg-paper">
              <iframe
                title="Map of Pune, Maharashtra, India (Sample Studio Location)"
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
