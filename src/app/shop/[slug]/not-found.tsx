import Link from "next/link";
import { PageBanner } from "@/components/layout/PageBanner";
import { getButtonClasses } from "@/components/ui/Button";

export default function ProductNotFound() {
  return (
    <>
      <PageBanner
        title="Painting Not Found"
        subtitle="This artwork may have been archived or the link is incorrect."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: "Not Found" },
        ]}
      />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="border border-ink/10 bg-paper p-8 text-center sm:p-12">
          <p className="font-heading text-5xl font-bold text-brand">404</p>
          <h2 className="mt-3 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
            Artwork Not Available
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75 sm:text-base">
            We could not find an active painting at this address. Browse the
            available works in our shop.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/shop"
              className={getButtonClasses({ variant: "solid" })}
            >
              Browse Shop
            </Link>
            <Link
              href="/"
              className={getButtonClasses({ variant: "outline" })}
            >
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
