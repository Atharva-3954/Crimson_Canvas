import { cacheLife } from "next/cache";
import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { FOOTER_QUICK_LINKS } from "@/lib/navigation";
import { SITE_CONTACT, SOCIAL_LINKS } from "@/lib/site-config";

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

/**
 * Site-wide footer with studio summary, navigation links, contact details, and attribution note.
 */
export async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer className="border-t border-white/10 bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandMark className="h-6 w-6 shrink-0" />
            <span className="font-heading text-xl font-bold uppercase tracking-wider">
              Crimson Canvas
            </span>
          </Link>
          <p className="text-sm leading-relaxed text-white/75">
            An independent contemporary painting studio and gallery storefront
            focused on bold brushwork, curated collections, and archival craft.
          </p>
        </div>

        <div>
          <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-white">
            Quick Links
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            {FOOTER_QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="transition-colors hover:text-brand"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-white">
            Studio Contact
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>{SITE_CONTACT.location}</li>
            <li>{SITE_CONTACT.email}</li>
            {SITE_CONTACT.phone ? <li>{SITE_CONTACT.phone}</li> : null}
          </ul>
        </div>

        <div>
          <h2 className="font-heading text-base font-semibold uppercase tracking-wider text-white">
            Socials
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  className="transition-colors hover:text-brand"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-white/65 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>&copy; {currentYear} Crimson Canvas. All rights reserved.</p>
          <p>
            Crimson Canvas is a portfolio project by Atharva Magare. Artworks
            are AI-generated and no orders are fulfilled.
          </p>
        </div>
      </div>
    </footer>
  );
}
