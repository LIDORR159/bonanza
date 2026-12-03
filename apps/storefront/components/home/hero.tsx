import type { StoreHomepageSection } from "@bonanza/types"
import Image from "next/image"
import { ProductCard } from "@/components/product/product-card"
import { BookingLink } from "@/components/ui/booking-link"
import { ButtonLink } from "@/components/ui/button"
import { getT } from "@/lib/i18n/server"
import type { CatalogItem } from "@/lib/medusa/catalog"

/** Shown until a hero photograph is uploaded in the admin. */
const DEFAULT_IMAGE = "/home/hero.jpg"

const isExternal = (url: string) => /^https?:\/\//.test(url)

/**
 * The opening section: a large headline, one line of copy and the two main
 * actions on the reading side, over a photograph that fills most of the
 * section and dissolves into the background under the text (the fades are in
 * globals.css). On phones the photograph fills the top and the text sits over
 * its lower edge.
 *
 * The first action is normally the booking link, which leaves the site, so it
 * opens in a new tab. When a product rail directly follows the hero, its cards
 * overlap the hero's bottom edge.
 */
export function Hero({
  section,
  products,
  productsTitle,
  tagline,
}: {
  section: Pick<
    StoreHomepageSection,
    "title" | "subtitle" | "image_url" | "image_alt" | "cta" | "secondary_cta"
  >
  /** Cards that overlap the hero's bottom edge. */
  products?: CatalogItem[]
  productsTitle?: string | null
  /** The line above the headline, from site settings. */
  tagline?: string | null
}) {
  const t = getT()
  const overlap = (products ?? []).slice(0, 4)
  const primary = section.cta ?? { label: t.home.shopNow, url: "/products" }

  return (
    <>
      <section className="grain relative isolate overflow-hidden bg-ink-900">
        {/* 80% of the width on wide screens, on the side away from the text. On a
            phone it is kept short, so the buttons stay above the floating
            buttons on the first screen. */}
        <div className="relative h-[19rem] animate-fade sm:h-[28rem] lg:absolute lg:inset-y-0 lg:end-0 lg:h-auto lg:w-[80%]">
          <Image
            src={section.image_url || DEFAULT_IMAGE}
            alt={section.image_alt ?? ""}
            fill
            priority
            sizes="(min-width: 1024px) 80vw, 100vw"
            className="object-cover object-[35%_40%]"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-black/15" />
          <div
            aria-hidden="true"
            className="hero-fade-side absolute inset-0 max-lg:hidden"
          />
          <div aria-hidden="true" className="hero-fade-edges absolute inset-0" />
        </div>

        <div
          className={`container-site relative z-10 -mt-28 sm:-mt-40 lg:mt-0 lg:flex lg:min-h-[41rem] lg:items-center ${
            overlap.length ? "pb-44 sm:pb-52 lg:pb-60 lg:pt-20" : "pb-12 lg:py-20"
          }`}
        >
          <div className="animate-rise lg:max-w-[35rem]">
            <p className="eyebrow mb-5">
              <bdi dir="ltr">{tagline || t.brand.tagline}</bdi>
            </p>
            <h1 className="text-[2.6rem] font-black leading-[1.04] sm:text-6xl lg:text-7xl">
              {section.title || t.brand.name}
            </h1>
            {section.subtitle && (
              <p className="mt-5 max-w-md text-lg leading-relaxed text-mist-200">
                {section.subtitle}
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              {isExternal(primary.url) ? (
                <BookingLink href={primary.url} label={primary.label} size="lg" icon />
              ) : (
                <ButtonLink href={primary.url} size="lg">
                  {primary.label}
                </ButtonLink>
              )}
              {section.secondary_cta && (
                <ButtonLink
                  href={section.secondary_cta.url}
                  size="lg"
                  variant="secondary"
                  // Readable where it sits over the photograph.
                  className="bg-ink-950/35"
                >
                  {section.secondary_cta.label}
                </ButtonLink>
              )}
            </div>
          </div>
        </div>
      </section>

      {overlap.length > 0 && (
        <section
          aria-label={productsTitle ?? t.home.featuredFallbackTitle}
          className="container-site relative z-10 -mt-36 sm:-mt-44 lg:-mt-48"
        >
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {overlap.map((product, index) => (
              <li
                key={product.id}
                className="animate-rise"
                style={{ animationDelay: `${120 + index * 80}ms` }}
              >
                <ProductCard
                  product={product}
                  priority
                  sizes="(min-width: 1024px) 22vw, 46vw"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
