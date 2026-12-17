import { PageBanner } from "@/components/layout/PageBanner";
import { ShopCatalogSkeleton } from "@/components/shop/ShopCatalog";

export default function ShopLoading() {
  return (
    <>
      <PageBanner
        title="Shop Paintings"
        subtitle="Browse available works, search by title, and filter by category or price."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ShopCatalogSkeleton />
        </div>
      </section>
    </>
  );
}
