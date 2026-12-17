import { SOCIAL_LINKS } from "@/lib/navigation";
import type {
  AboutPageContent,
  ProjectItem,
  ReviewItem,
  ServiceItem,
  TeamMember,
} from "@/types/pages";

export const ABOUT_PAGE_CONTENT: AboutPageContent = {
  imageSrc: "/images/about-studio.png",
  imageAlt:
    "Large dark charcoal and crimson abstract canvas painting inside the studio",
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
      id: "sold-vermilion-fold",
      title: "Vermilion Fold",
      medium: "Acrylic on linen",
      dimensions: "24 x 30 in",
      imageSrc: "/images/sold-1.png",
      imageAlt:
        "Warm ivory canvas crossed by a bold crimson diagonal band and dark ink circle",
    },
    {
      id: "sold-night-study",
      title: "Night Study II",
      medium: "Mixed media on canvas",
      dimensions: "30 x 40 in",
      imageSrc: "/images/sold-2.png",
      imageAlt:
        "Charcoal abstract composition lifted by a crimson pillar and bone geometry",
    },
    {
      id: "sold-stone-horizon",
      title: "Stone Horizon",
      medium: "Acrylic & grit",
      dimensions: "20 x 28 in",
      imageSrc: "/images/sold-3.png",
      imageAlt:
        "Sand-toned minimalist artwork featuring muted red structure and slate orb",
    },
    {
      id: "sold-oxblood-frame",
      title: "Oxblood Frame",
      medium: "Acrylic on stretched canvas",
      dimensions: "24 x 36 in",
      imageSrc: "/images/sold-4.png",
      imageAlt:
        "Deep oxblood and espresso painting balanced with an off-white geometric shape",
    },
  ],
};

export const PROJECTS_LIST: readonly ProjectItem[] = [
  {
    id: "crimson-atrium",
    category: "Lobby Commission",
    title: "Crimson Atrium Diptych",
    imageSrc: "/images/project-1.png",
    imageAlt:
      "Deep ink and crimson abstract diptych created for a minimalist foyer",
  },
  {
    id: "paper-monolith",
    category: "Private Collection",
    title: "Paper & Monolith Series",
    imageSrc: "/images/project-2.png",
    imageAlt:
      "Warm ivory canvas featuring stark black and crimson architectural blocks",
  },
  {
    id: "charcoal-echo",
    category: "Gallery Exhibition",
    title: "Charcoal Echo Studies",
    imageSrc: "/images/project-3.png",
    imageAlt:
      "Slate-grey layered composition accented with vermilion brushwork",
  },
  {
    id: "quiet-geometry",
    category: "Interior Collaboration",
    title: "Quiet Geometry Triptych",
    imageSrc: "/images/project-4.png",
    imageAlt:
      "Stone-beige textured abstract painting paired with a crisp red wedge",
  },
];

export const TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: "studio-artist-1",
    name: "Studio Artist",
    role: "Lead Acrylic Painter",
    imageSrc: "/images/team/ronit.jpg",
    imageAlt: "Abstract geometric studio emblem in charcoal, crimson, and ivory",
    socials: SOCIAL_LINKS,
  },
  {
    id: "studio-curator-2",
    name: "Studio Curator",
    role: "Gallery Curator",
    imageSrc: "/images/team/atharva.png",
    imageAlt: "Abstract geometric studio emblem in warm paper, ink, and red",
    socials: SOCIAL_LINKS,
  },
  {
    id: "studio-framer-3",
    name: "Archival Framer",
    role: "Custom Frame Maker",
    imageSrc: "/images/team/gaurav.jpg",
    imageAlt: "Abstract geometric studio emblem in slate, ivory, and crimson",
    socials: SOCIAL_LINKS,
  },
  {
    id: "art-advisor-4",
    name: "Art Advisor",
    role: "Sales Consultant",
    imageSrc: "/images/team/vipul.jpg",
    imageAlt: "Abstract geometric studio emblem in slate, ivory, and crimson",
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
    imageSrc: "/images/review-1.png",
    imageAlt: "Abstract geometric avatar badge for Collector One",
  },
  {
    id: "review-2",
    name: "Interior Studio Two (Sample)",
    role: "Sample Design Partner",
    rating: 5,
    text: "Clear dimension notes and framing guidance made placing two companion canvases in a client dining room straightforward.",
    imageSrc: "/images/review-2.png",
    imageAlt: "Abstract geometric avatar badge for Interior Studio Two",
  },
  {
    id: "review-3",
    name: "Gallery Patron Three (Sample)",
    role: "Sample Print Collector",
    rating: 4,
    text: "Clean packaging, crisp corner protectors, and an authentic hand-signed certificate tucked neatly behind the stretcher bar.",
    imageSrc: "/images/review-3.png",
    imageAlt: "Abstract geometric avatar badge for Gallery Patron Three",
  },
  {
    id: "review-4",
    name: "Home Collector Four (Sample)",
    role: "Sample Commission Client",
    rating: 5,
    text: "Seeing colour swatches alongside progress photos helped us pick the exact scale and palette for a bright study wall.",
    imageSrc: "/images/review-4.png",
    imageAlt: "Abstract geometric avatar badge for Home Collector Four",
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

