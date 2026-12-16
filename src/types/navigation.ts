export interface NavSubItem {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  href?: string;
  items?: readonly NavSubItem[];
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

export interface ContactDetails {
  address: string;
  email: string;
  phone: string;
}

