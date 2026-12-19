import Image from "next/image";
import Link from "next/link";
import { ProductActions } from "@/components/shop/ProductActions";
import { formatPriceInr } from "@/lib/format";
import type { ShopProductCardItem } from "@/types/shop";

interface ProductCardProps {
  product: ShopProductCardItem;
}

/**
 * Gallery shop card displaying painting preview, category, title, INR price, sold-out badge, and cart/wishlist actions.
 */
export function ProductCard({ product }: ProductCardProps) {
  const isSoldOut = product.stock <= 0;

  return (
    <article className="group flex min-w-0 flex-col justify-between border border-ink/10 bg-white transition-colors duration-200 hover:border-brand motion-reduce:transition-none">
      <Link
        href={`/shop/${product.slug}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-paper">
          <Image
            src={product.image_path}
            alt={product.title}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 380px"
            className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />

          {isSoldOut ? (
            <span className="absolute top-3 left-3 bg-ink px-3 py-1 font-heading text-xs font-medium uppercase tracking-widest text-white">
              Sold Out
            </span>
          ) : null}
        </div>

        <div className="border-t border-ink/10 p-5">
          <p className="font-heading text-xs font-medium uppercase tracking-widest text-brand-text">
            {product.category}
          </p>
          <h2 className="mt-1 font-heading text-xl font-bold uppercase tracking-wide text-ink transition-colors group-hover:text-brand motion-reduce:transition-none">
            {product.title}
          </h2>
          <p className="mt-2 font-heading text-lg font-semibold text-ink">
            {formatPriceInr(product.price_paise)}
          </p>
        </div>
      </Link>

      <ProductActions
        productId={product.id}
        productTitle={product.title}
        stock={product.stock}
        compact
      />
    </article>
  );
}
