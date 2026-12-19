import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { ListSyncNotice } from "@/components/shop/ListSyncNotice";
import { ProductActions } from "@/components/shop/ProductActions";
import { ProductReviewsSection } from "@/components/shop/ProductReviewsSection";
import { getButtonClasses } from "@/components/ui/Button";
import { formatPriceInr } from "@/lib/format";
import { getActiveProductBySlug } from "@/lib/products";
import { getSiteUrl } from "@/lib/seo";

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
  const siteUrl = getSiteUrl();
  const wholeRupees = Math.floor(product.price_paise / 100);
  const paisePart = String(product.price_paise % 100).padStart(2, "0");
  const productImageUrl =
    product.image_path.startsWith("http") || !siteUrl
      ? product.image_path
      : `${siteUrl}${product.image_path}`;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    category: product.category,
    image: productImageUrl,
    ...(siteUrl
      ? { url: `${siteUrl}/shop/${encodeURIComponent(product.slug)}` }
      : {}),
    brand: {
      "@type": "Brand",
      name: "Crimson Canvas",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: `${wholeRupees}.${paisePart}`,
      availability: isInStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  const safeJsonLd = JSON.stringify(productJsonLd).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd }}
      />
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

              <ProductActions
                productId={product.id}
                productTitle={product.title}
                stock={product.stock}
              />

              <ListSyncNotice scope="both" />
            </div>
          </div>

          <Suspense
            fallback={
              <div className="mt-14 h-48 border border-ink/10 bg-paper motion-safe:animate-pulse" />
            }
          >
            <ProductReviewsSection productId={product.id} />
          </Suspense>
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
