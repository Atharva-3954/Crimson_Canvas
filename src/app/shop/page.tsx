import { Suspense } from "react";
import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { ListSyncNotice } from "@/components/shop/ListSyncNotice";
import {
  ShopCatalog,
  ShopCatalogSkeleton,
} from "@/components/shop/ShopCatalog";
import type { RawSearchParams } from "@/types/shop";

export const metadata: Metadata = {
  title: "Shop Paintings | Crimson Canvas",
  description:
    "Browse active original paintings by Crimson Canvas, search by title, filter by category, and sort by INR price.",
};

interface ShopPageProps {
  searchParams: Promise<RawSearchParams>;
}

export default function ShopPage({ searchParams }: ShopPageProps) {
  return (
    <>
      <PageBanner
        title="Shop Paintings"
        subtitle="Browse available works, search by title, and filter by category or price."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ListSyncNotice scope="both" className="mb-6" />
          <Suspense fallback={<ShopCatalogSkeleton />}>
            <ShopCatalog searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
