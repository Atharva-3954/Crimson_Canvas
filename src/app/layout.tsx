import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { NavbarWrapper } from "@/components/layout/NavbarWrapper";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { getMetadataBase } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: "Crimson Canvas | Painting Gallery & Shop",
  description:
    "A curated painting gallery and shop featuring contemporary canvas artworks.",
  openGraph: {
    type: "website",
    siteName: "Crimson Canvas",
    title: "Crimson Canvas | Painting Gallery & Shop",
    description:
      "A curated painting gallery and shop featuring contemporary canvas artworks.",
    images: [
      {
        url: "/images/hero.png",
        alt: "Crimson Canvas contemporary painting gallery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Crimson Canvas | Painting Gallery & Shop",
    description:
      "A curated painting gallery and shop featuring contemporary canvas artworks.",
    images: ["/images/hero.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${oswald.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-brand focus:px-4 focus:py-2.5 focus:font-heading focus:text-sm focus:font-semibold focus:uppercase focus:tracking-wider focus:text-white"
        >
          Skip to main content
        </a>
        <Suspense
          fallback={
            <header
              aria-hidden="true"
              className="sticky top-0 z-50 h-16 border-b border-white/10 bg-ink"
            />
          }
        >
          <NavbarWrapper />
        </Suspense>
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer />
        <ScrollToTop />
      </body>
    </html>
  );
}
