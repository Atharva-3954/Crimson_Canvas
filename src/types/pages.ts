import type { GalleryArtwork } from "@/types/home";
import type { SocialLink } from "@/types/navigation";

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

export interface AboutPageContent {
  imageSrc: string;
  imageAlt: string;
  secondaryImageSrc: string;
  secondaryImageAlt: string;
  highlightLabel: string;
  heading: string;
  paragraphs: readonly string[];
  stats: readonly StatItem[];
  ctaLabel: string;
  ctaHref: string;
  recentlySoldTitle: string;
  recentlySoldSubtitle: string;
  recentlySoldArtworks: readonly GalleryArtwork[];
}

export interface ProjectItem {
  id: string;
  category: string;
  title: string;
  imageSrc: string;
  imageAlt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  imageSrc: string;
  imageAlt: string;
  socials: readonly SocialLink[];
}

export interface ReviewItem {
  id: string;
  name: string;
  role: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  imageSrc: string;
  imageAlt: string;
}

export type ServiceIconKey =
  | "brush"
  | "frame"
  | "compass"
  | "sparkles"
  | "truck"
  | "shield";

export interface ServiceItem {
  id: string;
  icon: ServiceIconKey;
  title: string;
  description: string;
}

