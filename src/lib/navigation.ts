import type {
  ContactDetails,
  NavItem,
  NavSubItem,
  SocialLink,
} from "@/types/navigation";

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Pages",
    items: [
      { label: "About", href: "/about" },
      { label: "Projects", href: "/projects" },
      { label: "Team", href: "/team" },
      { label: "Reviews", href: "/reviews" },
    ],
  },
  { label: "Services", href: "/services" },
  {
    label: "Shop",
    items: [
      { label: "Products", href: "/shop" },
      { label: "Wishlist", href: "/wishlist" },
      { label: "Cart", href: "/cart" },
      { label: "Checkout", href: "/checkout" },
    ],
  },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_QUICK_LINKS: readonly NavSubItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Services", href: "/services" },
  { label: "Shop", href: "/shop" },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_CONTACT: ContactDetails = {
  address: "000 Demo Gallery Lane, Sample City 000000",
  email: "demo@crimson-canvas.example",
  phone: "+00 0000 000 000",
};

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { label: "Instagram", href: "#" },
  { label: "Pinterest", href: "#" },
  { label: "Behance", href: "#" },
  { label: "X", href: "#" },
];

/**
 * Checks whether the current pathname matches a given route path.
 */
export function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

