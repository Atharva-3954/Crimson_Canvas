import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { NavbarWrapper } from "@/components/layout/NavbarWrapper";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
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
  title: "Crimson Canvas | Painting Gallery & Shop",
  description:
    "A curated painting gallery and shop featuring contemporary canvas artworks.",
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
        <main className="flex-1">{children}</main>
        <Footer />
        <ScrollToTop />
      </body>
    </html>
  );
}
