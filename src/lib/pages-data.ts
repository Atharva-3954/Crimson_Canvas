import { SOCIAL_LINKS } from "@/lib/navigation";
import type {
  AboutPageContent,
  ProjectItem,
  ReviewItem,
  ServiceItem,
  TeamMember,
} from "@/types/pages";

export const ABOUT_PAGE_CONTENT: AboutPageContent = {
  imageSrc: "/images/about-main.png",
  imageAlt: "Dynamic figure painted in expressive red, teal, and gold strokes",
  secondaryImageSrc: "/images/about-small.png",
  secondaryImageAlt: "Painted portrait of a serene face on a crimson canvas",
  highlightLabel: "Independent Studio · Sample Bio",
  heading: "Built Around Bold Colour & Tactile Canvas",
  paragraphs: [
    "Crimson Canvas started as a quiet practice focused on high-contrast modern paintings. Each piece is layered by hand using archival acrylics, mineral texture mediums, and heavyweight cotton linen.",
    "Rather than chasing fleeting trends, the studio keeps a restrained palette of deep ink, warm paper, and vivid crimson so every artwork settles naturally into residential and gallery walls.",
  ],
  stats: [
    { id: "works", value: "48+", label: "Sample Original Works" },
    { id: "shows", value: "12", label: "Sample Studio Shows" },
    { id: "linen", value: "100%", label: "Archival Cotton Linen" },
  ],
  ctaLabel: "Get Started",
  ctaHref: "/shop",
  recentlySoldTitle: "Recently Sold",
  recentlySoldSubtitle:
    "Sample archive of collector pieces (swipe, use buttons, or press arrow keys).",
  recentlySoldArtworks: [
    {
      id: "sold-abstract-blocks",
      title: "Crimson & Gold Blocks",
      medium: "Acrylic on linen",
      dimensions: "24 x 30 in",
      imageSrc: "/images/art-6.png",
      imageAlt: "Abstract blocks painted in crimson, teal, ink, and gold",
    },
    {
      id: "sold-red-sun",
      title: "Red Sun Over Water",
      medium: "Mixed media on canvas",
      dimensions: "30 x 40 in",
      imageSrc: "/images/art-7.png",
      imageAlt: "Red sun setting over dark impasto ocean waves",
    },
    {
      id: "sold-panther",
      title: "Shadow Panther",
      medium: "Acrylic impasto",
      dimensions: "20 x 28 in",
      imageSrc: "/images/art-8.png",
      imageAlt: "Black panther painted against bold crimson brushstrokes",
    },
    {
      id: "sold-stag",
      title: "Golden Stag",
      medium: "Acrylic on stretched canvas",
      dimensions: "24 x 36 in",
      imageSrc: "/images/art-9.png",
      imageAlt: "Painted stag portrait with crimson and gold leaf accents",
    },
  ],
};

export const PROJECTS_LIST: readonly ProjectItem[] = [
  {
    id: "stag-study",
    category: "Wildlife Series",
    title: "Crimson & Gold Stag",
    imageSrc: "/images/art-9.png",
    imageAlt: "Textured painting of a stag highlighted in crimson and gold",
  },
  {
    id: "koi-harmony",
    category: "Private Collection",
    title: "Four Koi in Motion",
    imageSrc: "/images/art-10.png",
    imageAlt: "Red and gold koi fish swirling through dark teal water",
  },
  {
    id: "scarlet-dancer",
    category: "Gallery Exhibition",
    title: "Scarlet Dancer Study",
    imageSrc: "/images/art-11.png",
    imageAlt: "Dancer in a flowing red dress painted with golden highlights",
  },
  {
    id: "alpine-sunset",
    category: "Landscape Commission",
    title: "Mountain Sunset",
    imageSrc: "/images/art-12.png",
    imageAlt: "Mountain peaks glowing beneath a fiery crimson and gold sunset",
  },
];

export const TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: "studio-artist-1",
    name: "Studio Artist",
    role: "Lead Acrylic Painter",
    imageSrc: "/images/team/ronit.jpg",
    imageAlt: "Portrait of Studio Artist, Lead Acrylic Painter",
    socials: SOCIAL_LINKS,
  },
  {
    id: "studio-curator-2",
    name: "Studio Curator",
    role: "Gallery Curator",
    imageSrc: "/images/team/atharva.png",
    imageAlt: "Portrait of Studio Curator, Gallery Curator",
    socials: SOCIAL_LINKS,
  },
  {
    id: "studio-framer-3",
    name: "Archival Framer",
    role: "Custom Frame Maker",
    imageSrc: "/images/team/gaurav.jpg",
    imageAlt: "Portrait of Archival Framer, Custom Frame Maker",
    socials: SOCIAL_LINKS,
  },
  {
    id: "art-advisor-4",
    name: "Art Advisor",
    role: "Sales Consultant",
    imageSrc: "/images/team/Vipul.jpg",
    imageAlt: "Portrait of Art Advisor, Sales Consultant",
    socials: SOCIAL_LINKS,
  },
];

export const REVIEWS_LIST: readonly ReviewItem[] = [
  {
    id: "review-1",
    name: "Collector One (Sample)",
    role: "Sample Residential Client",
    rating: 5,
    text: "The crimson brushwork anchors our living area without feeling loud. Texture and matte varnish look rich even in evening light.",
    imageSrc: "/images/avatar-5.png",
    imageAlt: "Painted portrait of fictional collector one",
  },
  {
    id: "review-2",
    name: "Interior Studio Two (Sample)",
    role: "Sample Design Partner",
    rating: 5,
    text: "Clear dimension notes and framing guidance made placing two companion canvases in a client dining room straightforward.",
    imageSrc: "/images/avatar-6.png",
    imageAlt: "Painted portrait of fictional design partner two",
  },
  {
    id: "review-3",
    name: "Gallery Patron Three (Sample)",
    role: "Sample Print Collector",
    rating: 4,
    text: "Clean packaging, crisp corner protectors, and an authentic hand-signed certificate tucked neatly behind the stretcher bar.",
    imageSrc: "/images/avatar-7.png",
    imageAlt: "Painted portrait of fictional gallery patron three",
  },
  {
    id: "review-4",
    name: "Home Collector Four (Sample)",
    role: "Sample Commission Client",
    rating: 5,
    text: "Seeing colour swatches alongside progress photos helped us pick the exact scale and palette for a bright study wall.",
    imageSrc: "/images/avatar-1.png",
    imageAlt: "Painted portrait of fictional home collector four",
  },
];

export const SERVICES_LIST: readonly ServiceItem[] = [
  {
    id: "custom-commissions",
    icon: "brush",
    title: "Custom Commissions",
    description:
      "Bespoke canvas dimensions and restrained colour palettes painted to suit your wall proportions and lighting.",
  },
  {
    id: "archival-framing",
    icon: "frame",
    title: "Archival Framing",
    description:
      "Kiln-dried hardwood floater frames and acid-free mounts finished in matte black, natural oak, or gallery white.",
  },
  {
    id: "space-curation",
    icon: "compass",
    title: "Space Curation",
    description:
      "Scale mockups and placement advice for homes, quiet studios, and boutique hospitality interiors.",
  },
  {
    id: "surface-restoration",
    icon: "sparkles",
    title: "Varnish & Care",
    description:
      "UV-protective matte varnish finishing and routine surface dusting guidelines for lasting pigment clarity.",
  },
  {
    id: "studio-crating",
    icon: "truck",
    title: "Safe Crating",
    description:
      "Corner-guarded double boxing and moisture-sealed wrapping prepared carefully before every dispatch.",
  },
  {
    id: "authenticity-records",
    icon: "shield",
    title: "Authenticity Notes",
    description:
      "Every original painting includes a signed title card noting medium, canvas weight, and completion year.",
  },
];

