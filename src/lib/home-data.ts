import { SOCIAL_LINKS } from "@/lib/navigation";
import type {
  AboutContent,
  ArtOfPaintingContent,
  GalleryArtwork,
  HeroContent,
  TestimonialItem,
} from "@/types/home";

export const HERO_CONTENT: HeroContent = {
  eyebrow: "Crimson Canvas Studio",
  heading: "Aesthetic Heaven",
  tagline:
    "Bold brushwork, rich pigment, and contemporary canvases crafted to anchor quiet spaces.",
  ctaLabel: "Our Services",
  ctaHref: "/services",
  imageSrc: "/images/hero-painting.jpg",
  imageAlt:
    "Abstract crimson, charcoal, and ivory layered canvas painting in the studio",
  socialLinks: SOCIAL_LINKS,
};

export const ART_OF_PAINTING_CONTENT: ArtOfPaintingContent = {
  heading: "What is the Art of Painting?",
  description:
    "Painting turns raw pigment and surface tension into lasting presence. Every stroke balances movement, texture, and negative space.",
  ctaLabel: "Explore Projects",
  ctaHref: "/projects",
  cards: [
    {
      id: "color-form",
      icon: "palette",
      title: "Pigment & Emotion",
      description:
        "High-contrast crimson and earth tones layered by hand for depth that shifts with natural room light.",
    },
    {
      id: "surface-craft",
      icon: "layers",
      title: "Texture & Longevity",
      description:
        "Heavyweight primed linen and archival acrylics built to keep crisp edges and matte richness for years.",
    },
  ],
};

export const ABOUT_CONTENT: AboutContent = {
  heading: "Inside the Studio",
  subtitle: "Independent painting practice and curated shop.",
  description:
    "Crimson Canvas explores modern abstraction with restrained palettes and deliberate composition. Each canvas begins with charcoal studies before moving to layered acrylics and custom studio framing.",
  highlightLabel: "Studio Standard",
  highlightValue: "100% Original Works",
  highlightNote: "Signed on reverse with archival cotton canvas and varnish.",
  ctaLabel: "Get Started",
  ctaHref: "/shop",
  imageSrc: "/images/about-painting.png",
  imageAlt:
    "Textured ivory and crimson geometric study painted on stretched canvas",
};

export const EXPLORE_ART_HEADING = {
  title: "Explore Our Art",
  subtitle: "Swipe, click arrows, or use keyboard arrow keys to browse works.",
} as const;

export const GALLERY_ARTWORKS: readonly GalleryArtwork[] = [
  {
    id: "crimson-horizon",
    title: "Crimson Horizon",
    medium: "Acrylic on linen",
    dimensions: "24 x 30 in",
    imageSrc: "/images/art-1.png",
    imageAlt:
      "Ivory background painting crossed by a bold crimson diagonal band and charcoal circle",
  },
  {
    id: "ember-nocturne",
    title: "Ember Nocturne",
    medium: "Mixed media on canvas",
    dimensions: "30 x 40 in",
    imageSrc: "/images/art-2.png",
    imageAlt:
      "Dark charcoal abstract composition accented with vibrant red and warm bone forms",
  },
  {
    id: "quiet-vermilion",
    title: "Quiet Vermilion",
    medium: "Oil & acrylic study",
    dimensions: "18 x 24 in",
    imageSrc: "/images/art-3.png",
    imageAlt:
      "Warm stone-toned minimalist painting featuring a muted red pillar and slate sphere",
  },
  {
    id: "studio-study-iv",
    title: "Studio Study IV",
    medium: "Acrylic on raw canvas",
    dimensions: "24 x 36 in",
    imageSrc: "/images/art-4.png",
    imageAlt:
      "Deep oxblood and espresso painting lifted by an off-white architectural shape",
  },
  {
    id: "paper-and-ink",
    title: "Paper & Ink",
    medium: "Acrylic & charcoal",
    dimensions: "20 x 26 in",
    imageSrc: "/images/art-5.png",
    imageAlt:
      "Cool paper-grey minimalist canvas anchored by a stark ink silhouette and red stripe",
  },
];

export const TESTIMONIALS_HEADING = {
  title: "Collector Notes",
  subtitle: "Sample testimonials displayed for this portfolio preview.",
} as const;

export const SAMPLE_TESTIMONIALS: readonly TestimonialItem[] = [
  {
    id: "sample-1",
    quote:
      "The crimson tones anchor our living room without overpowering the space. Packaging and framing details felt thoughtful from start to finish.",
    author: "A. Verma (Sample)",
    role: "Demo Collector · Sample City",
    sampleLabel: "Sample Data",
  },
  {
    id: "sample-2",
    quote:
      "Clean brushwork and matte texture look even stronger in daylight. Seeing scale notes alongside each painting made choosing a piece effortless.",
    author: "R. Nair (Sample)",
    role: "Demo Interior Client · Sample City",
    sampleLabel: "Sample Data",
  },
];
