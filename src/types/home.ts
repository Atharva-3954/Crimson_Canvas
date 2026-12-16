import type { SocialLink } from "@/types/navigation";

export interface HeroContent {
  eyebrow: string;
  heading: string;
  tagline: string;
  ctaLabel: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
  socialLinks: readonly SocialLink[];
}

export type PillarIconKey = "palette" | "layers";

export interface ArtPillarCard {
  id: string;
  icon: PillarIconKey;
  title: string;
  description: string;
}

export interface ArtOfPaintingContent {
  heading: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  cards: readonly [ArtPillarCard, ArtPillarCard];
}

export interface AboutContent {
  heading: string;
  subtitle: string;
  description: string;
  highlightLabel: string;
  highlightValue: string;
  highlightNote: string;
  ctaLabel: string;
  ctaHref: string;
  imageSrc: string;
  imageAlt: string;
}

export interface GalleryArtwork {
  id: string;
  title: string;
  medium: string;
  dimensions: string;
  imageSrc: string;
  imageAlt: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  sampleLabel: string;
}

