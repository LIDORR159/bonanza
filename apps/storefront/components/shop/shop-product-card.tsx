import { Link } from "@/components/ui/link"
import { Price } from "@/components/ui/price"
import { getT } from "@/lib/i18n/server"
import type { CatalogItem } from "@/lib/medusa/catalog"
import { ProductImage } from "@/components/product/product-image"
import { AddToCartButton } from "./add-to-cart-button"

/**
 * The shop's product card: flatter than the site's, the picture on a grey
 * well, then brand, name, price and a full-width add-to-cart button.
 */
export function ShopProductCard({
  product,
  variantId,
}: {
  product: CatalogItem
  /** Set when the product has one version and can go to the cart from here. */
  variantId: string | null
}) {
  const t = getT()
  const href = `/products/${product.handle}`
  const hasRange =
    product.price != null && product.maxPrice != null && product.maxPrice > product.price

  return (
    <article className="flex h-full flex-col">
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block">
        <ProductImage
          src={product.thumbnail}
          alt=""
          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
          className="aspect-square"
        />
        {product.onSale && (
          <span className="absolute end-3.5 top-3.5 bg-ink-950 px-2.5 py-0.5 text-xs font-bold text-sage">
            {t.product.sale}
          </span>
        )}
      </Link>
      {product.brandName && (
        <p className="mt-4 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-mist-400">
          <bdi>{product.brandName}</bdi>
        </p>
      )}
      <h3 className="mt-1 line-clamp-2 text-[0.97rem] font-medium leading-snug">
        <Link href={href} className="hover:underline hover:underline-offset-4">
          {product.title}
        </Link>
      </h3>
      <Price
        amount={product.price}
        original={product.onSale ? product.originalPrice : null}
        from={hasRange}
        className="mt-2"
      />
      <div className="mt-auto pt-3.5">
        <AddToCartButton
          variantId={variantId}
          href={href}
          productTitle={product.title}
          className="inline-flex h-11 w-full items-center justify-center gap-2 border border-ink-500 text-sm font-semibold text-paper transition hover:border-paper disabled:opacity-60"
        />
      </div>
    </article>
  )
}

export function ShopProductGrid({
  products,
  variants,
}: {
  products: CatalogItem[]
  /** Product id → its only variant, for the products that have just one. */
  variants: Map<string, string>
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-7 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <ShopProductCard product={product} variantId={variants.get(product.id) ?? null} />
        </li>
      ))}
    </ul>
  )
}
