import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Heart,
  ShoppingBag,
} from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { Button, getButtonClasses } from "@/components/ui/Button";
import { formatPriceInr } from "@/lib/format";
import { getActiveProductBySlug } from "@/lib/products";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product, hasError } = await getActiveProductBySlug(slug);

  if (hasError) {
    return {
      title: "Artwork | Crimson Canvas",
      description: "View painting details in the Crimson Canvas shop.",
    };
  }

  if (!product) {
    return {
      title: "Painting Not Found | Crimson Canvas",
      description: "The requested painting is unavailable or could not be found.",
    };
  }

  return {
    title: `${product.title} | Crimson Canvas`,
    description: product.description,
  };
}

async function ProductDetailContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const { product, hasError } = await getActiveProductBySlug(slug);

  if (hasError) {
    return (
      <>
        <PageBanner
          title="Artwork Unavailable"
          subtitle="Unable to load painting details right now."
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Shop", href: "/shop" },
            { label: "Error" },
          ]}
        />
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div
            role="alert"
            className="border-l-4 border-brand bg-paper p-6 sm:p-8"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-brand"
              />
              <div>
                <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-ink">
                  Unable to Load Painting
                </h2>
                <p className="mt-1 text-sm text-ink/75">
                  We could not fetch this artwork right now. Please refresh or
                  return to the shop.
                </p>
                <div className="mt-5">
                  <Link
                    href="/shop"
                    className={getButtonClasses({ variant: "solid", size: "sm" })}
                  >
                    Back to Shop
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (!product) {
    notFound();
  }

  const isInStock = product.stock > 0;

  return (
    <>
      <PageBanner
        title={product.title}
        subtitle={`${product.category} · ${formatPriceInr(product.price_paise)}`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: product.title },
        ]}
      />

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/shop"
            className="mb-8 inline-flex items-center gap-2 font-heading text-xs font-medium uppercase tracking-widest text-ink/75 transition-colors hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Shop
          </Link>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-6">
              <div className="relative aspect-[4/5] w-full overflow-hidden border border-ink/10 bg-paper">
                <Image
                  src={product.image_path}
                  alt={product.title}
                  fill
                  sizes="(max-width: 1023px) 100vw, 560px"
                  className="object-cover"
                />
                {!isInStock ? (
                  <span className="absolute top-4 left-4 bg-ink px-3 py-1 font-heading text-xs font-medium uppercase tracking-widest text-white">
                    Sold Out
                  </span>
                ) : null}
              </div>
            </div>

            <div className="min-w-0 space-y-6 lg:col-span-6">
              <div>
                <p className="font-heading text-xs font-medium uppercase tracking-widest text-brand">
                  {product.category}
                </p>
                <h2 className="mt-1 font-heading text-3xl font-bold uppercase tracking-wide text-ink sm:text-4xl">
                  {product.title}
                </h2>
                <p className="mt-3 font-heading text-2xl font-bold text-ink sm:text-3xl">
                  {formatPriceInr(product.price_paise)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-y border-ink/10 py-4 text-sm">
                <span className="font-heading text-xs font-semibold uppercase tracking-wider text-ink/70">
                  Availability:
                </span>
                {isInStock ? (
                  <span className="inline-flex items-center bg-paper px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-ink">
                    In Stock ({product.stock} available)
                  </span>
                ) : (
                  <span className="inline-flex items-center bg-ink px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-white">
                    Sold Out
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-ink/80 sm:text-base">
                {product.description}
              </p>

              {product.medium || product.dimensions ? (
                <dl className="grid grid-cols-1 gap-4 border border-ink/10 bg-paper p-4 sm:grid-cols-2">
                  {product.medium ? (
                    <div>
                      <dt className="font-heading text-xs uppercase tracking-wider text-ink/60">
                        Medium
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {product.medium}
                      </dd>
                    </div>
                  ) : null}
                  {product.dimensions ? (
                    <div>
                      <dt className="font-heading text-xs uppercase tracking-wider text-ink/60">
                        Dimensions
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {product.dimensions}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    disabled
                    title="Cart functionality will be added in a later step"
                    className="gap-2"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    Add to Cart
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled
                    title="Wishlist functionality is visual only for now"
                    className="gap-2"
                  >
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    Wishlist
                  </Button>
                </div>
                <p className="text-xs text-ink/60">
                  Cart and wishlist buttons are disabled previews for this step.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ProductDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6"
      aria-busy="true"
      aria-label="Loading painting details"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 motion-safe:animate-pulse">
        <div className="aspect-[4/5] bg-paper lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <div className="h-4 w-24 bg-paper" />
          <div className="h-10 w-3/4 bg-paper" />
          <div className="h-8 w-32 bg-paper" />
          <div className="h-24 w-full bg-paper" />
        </div>
      </div>
    </div>
  );
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
