import type { SocialLink } from "@/types/navigation";

export interface SiteContactConfig {
  location: string;
  email: string;
  phone?: string;
}

export const SITE_CONTACT: SiteContactConfig = {
  location: "Pune, Maharashtra, India",
  // TODO: Replace with your real studio email address before launch.
  email: "hello@crimsoncanvas.in",
  // Phone intentionally omitted until a dedicated studio number is ready.
};

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { label: "Instagram", href: "#" },
  { label: "Pinterest", href: "#" },
  { label: "Behance", href: "#" },
  { label: "X", href: "#" },
];
