import Link from "next/link";
import { PageBanner } from "@/components/layout/PageBanner";

export default function NotFound() {
  return (
    <>
      <PageBanner
        title="Page Not Found"
        subtitle="The gallery room or artwork page you asked for could not be found."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "404" }]}
      />
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded border border-ink/10 bg-paper p-8 text-center sm:p-12">
          <p className="font-heading text-6xl font-bold text-brand">404</p>
          <h2 className="mt-3 font-heading text-2xl font-bold uppercase tracking-wide text-ink">
            Nothing Hanging Here Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75 sm:text-base">
            Return to the home page or browse our collection in the shop.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center justify-center border border-brand bg-brand px-6 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-white transition-colors hover:border-ink hover:bg-ink"
            >
              Back to Home
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center border border-ink bg-transparent px-6 py-2.5 font-heading text-sm font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:bg-brand hover:text-white"
            >
              Visit Shop
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

