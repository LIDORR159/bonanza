import type { CallToAction, StoreHomepageSection } from "@bonanza/types"
import Image from "next/image"
import type { ReactNode } from "react"
import { Reveal } from "@/components/ui/reveal"
import { ArrowIcon, LockIcon, MapPinIcon, TruckIcon, WhatsAppIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"
import { SITE_URL } from "@/lib/config"
import { formatPrice } from "@/lib/format"
import { getT } from "@/lib/i18n/server"
import { searchCatalog, sourceQuery, type CatalogItem } from "@/lib/medusa/catalog"
import { getFaq, getSettings, listBrands } from "@/lib/medusa/content"
import { getProductSummaries, type ProductSummary } from "@/lib/medusa/products"
import { getDepartments, shopContentLink } from "@/lib/shop"
import { whatsappUrl } from "@/lib/site"
import { FaqAccordion } from "./faq-accordion"
import { HeroMedia } from "./hero-media"
import { HeroPicks } from "./hero-picks"
import { ProductSlider } from "./product-slider"
import { ProductTabs } from "./product-tabs"
import { ShopProductGrid } from "./shop-product-card"

/**
 * The shop's home page, from the sections set up in the admin for the shop
 * (surface "shop"), in their order. A section whose data is empty renders
 * nothing, as on the barbershop site.
 */

/** Shown until a photograph is chosen for the shop hero in the admin. */
const DEFAULT_IMAGE = "/home/hero.jpg"

const square =
  "inline-flex h-[54px] items-center justify-center gap-2 px-8 text-[0.95rem] font-semibold tracking-[0.02em] transition"

async function products(section: StoreHomepageSection, fallbackLimit: number): Promise<CatalogItem[]> {
  const { items } = await searchCatalog({
    ...sourceQuery(section.settings.product_source),
    pageSize: section.settings.limit ?? fallbackLimit,
  })
  return items
}

/** The short line shown beside a product: its subtitle, else the start of its description. */
function shortText(summary: ProductSummary | undefined): string | null {
  const text = summary?.subtitle?.trim() || summary?.description?.replace(/\s+/g, " ").trim()
  if (!text) {
    return null
  }
  if (text.length <= 150) {
    return text
  }
  const cut = text.slice(0, 150)
  return `${cut.slice(0, cut.lastIndexOf(" ") > 90 ? cut.lastIndexOf(" ") : 150)}…`
}

const onlyVariants = (summaries: Map<string, ProductSummary>) =>
  new Map(
    [...summaries.values()]
      .filter((summary) => summary.onlyVariantId)
      .map((summary) => [summary.id, summary.onlyVariantId!])
  )

/** Headlines entered in the admin may break onto a new line with Enter. */
const lines = (text: string) =>
  text.split("\n").map((line, index, all) => (
    <span key={index}>
      {line}
      {index < all.length - 1 && <br />}
    </span>
  ))

/**
 * A button from the admin. `site:/path` leads to the barbershop site; another
 * outside address (the booking system) opens in a new tab.
 */
function Cta({ cta, className }: { cta: CallToAction; className: string }) {
  const t = getT()
  const url = shopContentLink(cta.url)
  const outside = /^https?:\/\//.test(url) && !(SITE_URL && url.startsWith(SITE_URL))
  if (outside) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
        {cta.label}
        <span className="sr-only"> ({t.booking.newTab})</span>
      </a>
    )
  }
  return (
    <Link href={url} className={className}>
      {cta.label}
    </Link>
  )
}

const Heading = ({ title, link }: { title: string; link?: CallToAction | null }) => (
  <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
    <h2 className="font-serif text-3xl font-medium sm:text-[2.5rem]">{title}</h2>
    {link && (
      <Link
        href={shopContentLink(link.url)}
        className="inline-flex items-center gap-1.5 text-sm text-mist-300 hover:text-paper"
      >
        {link.label}
        <ArrowIcon className="size-4" />
      </Link>
    )}
  </div>
)

const Block = ({ id, children, className = "" }: { id: string; children: ReactNode; className?: string }) => (
  <section id={id} className={`container-shop scroll-mt-32 ${className}`}>
    <Reveal>{children}</Reveal>
  </section>
)

// ── The hero ────────────────────────────────────────────────────────────────

async function ShopHero({ section }: { section: StoreHomepageSection }) {
  const t = getT()
  const picked = (await products(section, 3)).slice(0, 3)
  const summaries = await getProductSummaries(picked.map((item) => item.id))
  const primary = section.cta ?? { label: t.shop.allProducts, url: "/products" }

  return (
    <section className="relative isolate overflow-hidden border-b border-ink-700 bg-ink-900">
      <div className="relative h-[19rem] animate-fade sm:h-[28rem] lg:absolute lg:inset-y-0 lg:end-0 lg:h-auto lg:w-[80%]">
        <HeroMedia
          image={section.image_url || DEFAULT_IMAGE}
          alt={section.image_alt ?? ""}
          video={section.settings.video_url || null}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/20" />
        <div aria-hidden="true" className="hero-fade-side pointer-events-none absolute inset-0 max-lg:hidden" />
        <div aria-hidden="true" className="hero-fade-edges pointer-events-none absolute inset-0" />
      </div>

      <div className="container-shop relative z-10 -mt-28 pb-12 sm:-mt-40 lg:mt-0 lg:flex lg:min-h-[45rem] lg:items-center lg:py-20">
        <div className="w-full animate-rise">
          <div className="max-w-[39rem]">
            <p className="mb-4 text-xs font-semibold tracking-[0.26em] text-sage">
              <bdi dir="ltr">{t.shop.name}</bdi>
            </p>
            {section.subtitle && (
              // The line may be in another language (English above Hebrew); it
              // keeps the page's alignment and only its own text runs its way.
              <p className="mb-2 font-serif text-xl text-mist-200 sm:text-3xl">
                <bdi>{section.subtitle}</bdi>
              </p>
            )}
            <h1 className="font-serif text-[3.1rem] font-medium leading-[1.04] sm:text-7xl lg:text-[6.25rem] lg:leading-[1.02]">
              {lines(section.title || t.shop.name)}
            </h1>
            {section.body && (
              <p className="mt-6 max-w-[29rem] text-lg leading-relaxed text-mist-200 lg:text-[1.2rem]">
                {section.body}
              </p>
            )}
          </div>

          {/* One row: the buttons on the reading side, the picked products on
              the other, at the same height. */}
          <div className="mt-9 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
            <div className="flex flex-wrap gap-3">
              <Cta cta={primary} className={`${square} bg-paper text-ink-950 hover:bg-white`} />
              {section.secondary_cta && (
                <Cta
                  cta={section.secondary_cta}
                  className={`${square} border border-ink-500 bg-ink-950/35 text-paper hover:border-paper`}
                />
              )}
            </div>
            {picked.length > 0 && (
              <HeroPicks
                picks={picked.map((item) => ({
                  id: item.id,
                  title: item.title,
                  brand: item.brandName,
                  price: item.price != null ? formatPrice(item.price) : null,
                  image: item.thumbnail,
                  href: `/products/${item.handle}`,
                  text: shortText(summaries.get(item.id)),
                }))}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Everything below it ─────────────────────────────────────────────────────

async function Section({ section }: { section: StoreHomepageSection }) {
  const t = getT()
  switch (section.type) {
    case "shop_hero":
      return <ShopHero section={section} />

    case "product_slider": {
      const items = await products(section, 3)
      if (!items.length) {
        return null
      }
      const summaries = await getProductSummaries(items.map((item) => item.id))
      return (
        <ProductSlider
          label={section.title}
          slides={items.map((item) => ({
            id: item.id,
            title: item.title,
            text: shortText(summaries.get(item.id)),
            price: item.price != null ? formatPrice(item.price) : null,
            originalPrice:
              item.onSale && item.originalPrice != null ? formatPrice(item.originalPrice) : null,
            image: item.thumbnail,
            href: `/products/${item.handle}`,
            variantId: summaries.get(item.id)?.onlyVariantId ?? null,
          }))}
        />
      )
    }

    case "categories": {
      const tiles = (await getDepartments(t.shop.from))
        .flatMap((department) => department.tiles)
        .slice(0, section.settings.limit ?? 8)
      if (!tiles.length) {
        return null
      }
      return (
        <Block id={section.key} className="mt-20 lg:mt-24">
          <Heading
            title={section.title ?? t.shop.categoriesTitle}
            link={section.cta ?? { label: t.shop.allCategories, url: "/products" }}
          />
          <ul className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 md:grid-cols-3 lg:grid-cols-4">
            {tiles.map((tile) => (
              <li key={tile.id} className="bg-ink-900">
                <Link href={tile.href} className="group block p-4 sm:p-[1.375rem]">
                  <span className="relative block aspect-square bg-[radial-gradient(55%_48%_at_50%_48%,rgb(255_255_255/0.13),transparent_72%)]">
                    {tile.image && (
                      <Image
                        src={tile.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 20vw, 45vw"
                        className="object-contain p-[17%] transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </span>
                  <span className="mt-2.5 flex items-center justify-between gap-2.5">
                    <span className="font-semibold sm:text-[1.05rem]">{tile.name}</span>
                    <ArrowIcon className="size-[18px] text-mist-400 transition group-hover:text-paper" />
                  </span>
                  {tile.from && <span className="mt-0.5 block text-sm text-mist-400">{tile.from}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )
    }

    case "product_tabs": {
      const limit = section.settings.limit ?? 8
      const tabs = section.settings.tabs?.length
        ? section.settings.tabs
        : [
            { label: t.shop.newArrivals, product_source: { type: "newest" as const } },
            { label: t.shop.saleTab, product_source: { type: "on_sale" as const } },
          ]
      const lists = await Promise.all(
        tabs.slice(0, 3).map(async (tab) => ({
          label: tab.label,
          items: (await searchCatalog({ ...sourceQuery(tab.product_source), pageSize: limit })).items,
        }))
      )
      const filled = lists.filter((list) => list.items.length)
      if (!filled.length) {
        return null
      }
      const variants = onlyVariants(
        await getProductSummaries([...new Set(filled.flatMap((list) => list.items.map((item) => item.id)))])
      )
      const link = section.cta ?? { label: t.shop.allProducts, url: "/products" }
      return (
        <Block id={section.key} className="mt-20 lg:mt-24">
          {section.title && <h2 className="sr-only">{section.title}</h2>}
          <ProductTabs
            link={{ label: link.label, href: shopContentLink(link.url) }}
            tabs={filled.map((list) => ({
              label: list.label,
              panel: <ShopProductGrid products={list.items} variants={variants} />,
            }))}
          />
        </Block>
      )
    }

    case "editorial":
      return (
        <section id={section.key} className="mt-24 scroll-mt-32 bg-sage-deep text-ink-950 lg:mt-28">
          <div
            className={`container-shop grid ${section.image_url ? "lg:grid-cols-2" : ""}`}
          >
            {section.image_url && (
              <div className="relative -mx-5 min-h-[18rem] bg-ink-950 sm:min-h-[24rem] md:-mx-10 lg:mx-0 lg:min-h-[28.75rem]">
                <Image
                  src={section.image_url}
                  alt={section.image_alt ?? ""}
                  fill
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
            )}
            <div className={`flex flex-col justify-center py-14 lg:py-16 ${section.image_url ? "lg:ps-16" : "mx-auto max-w-3xl text-center"}`}>
              {section.subtitle && (
                <p className="mb-4 text-xs font-bold tracking-[0.2em]">{section.subtitle}</p>
              )}
              {section.title && (
                <h2 className="font-serif text-4xl font-medium leading-[1.15] lg:text-[2.9rem]">
                  {lines(section.title)}
                </h2>
              )}
              {section.body && (
                <p className="mt-5 max-w-[27.5rem] whitespace-pre-line text-[1.05rem] leading-relaxed">
                  {section.body}
                </p>
              )}
              {(section.cta || section.secondary_cta) && (
                <div className={`mt-8 flex flex-wrap gap-3 ${section.image_url ? "" : "justify-center"}`}>
                  {section.cta && (
                    <Cta cta={section.cta} className={`${square} h-[52px] bg-ink-950 text-paper hover:bg-ink-900`} />
                  )}
                  {section.secondary_cta && (
                    <Cta
                      cta={section.secondary_cta}
                      className={`${square} h-[52px] border border-ink-950 text-ink-950 hover:bg-ink-950/10`}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )

    case "brands": {
      const brands = (await listBrands({ featured: true })).slice(0, section.settings.limit ?? 8)
      if (!brands.length) {
        return null
      }
      return (
        <Block id={section.key} className="mt-24">
          <h2 className="mb-7 text-center font-serif text-3xl font-medium sm:text-[2.5rem]">
            {section.title ?? t.shop.brandsTitle}
          </h2>
          <ul className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-4 lg:grid-cols-8">
            {brands.map((brand) => (
              <li key={brand.id} className="bg-ink-950">
                <Link
                  href={`/brands/${brand.handle}`}
                  className="flex min-h-24 items-center justify-center p-3 text-center font-serif text-xl font-medium text-mist-200 transition hover:text-paper"
                >
                  <bdi>{brand.name}</bdi>
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )
    }

    case "faq": {
      const [items, settings] = await Promise.all([getFaq(), getSettings()])
      if (!items.length) {
        return null
      }
      const whatsapp = whatsappUrl(
        settings.contact_whatsapp || settings.contact_phone,
        t.shop.productQuestionMessage
      )
      return (
        <Block id={section.key} className="mt-24">
          <div className="grid items-start gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,27.5rem)_minmax(0,1fr)]">
            <div>
              <p className="mb-4 flex items-center gap-3 text-[0.8rem] font-semibold text-sage">
                {section.subtitle ?? t.shop.faqEyebrow}
                <span aria-hidden="true" className="block h-px w-10 bg-sage" />
              </p>
              <h2 className="font-serif text-4xl font-medium leading-[1.08] sm:text-[3.5rem]">
                {lines(section.title ?? t.shop.faqTitle)}
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-mist-300">{section.body ?? t.shop.faqText}</p>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${square} mt-7 bg-paper text-ink-950 hover:bg-white`}
                >
                  <WhatsAppIcon className="size-5" />
                  {/* The admin sets only the button's text; the number comes from site settings. */}
                  {section.cta?.label || t.shop.askOnWhatsapp}
                  <span className="sr-only"> ({t.booking.newTab})</span>
                </a>
              )}
            </div>
            <FaqAccordion items={items} />
          </div>
        </Block>
      )
    }

    case "promises": {
      const promises = (section.body ?? "")
        .split("\n")
        .map((line) => line.split("|").map((part) => part.trim()))
        .filter(([title]) => title)
      if (!promises.length) {
        return null
      }
      const icons = [TruckIcon, MapPinIcon, LockIcon, WhatsAppIcon]
      return (
        <section id={section.key} className="mt-24 border-y border-ink-700">
          {section.title && <h2 className="sr-only">{section.title}</h2>}
          <ul className="container-shop grid sm:grid-cols-2 lg:grid-cols-4">
            {promises.map(([title, text], index) => {
              const Icon = icons[index % icons.length]!
              return (
                <li key={index} className="flex gap-3.5 px-1 py-6 sm:px-6 sm:py-8">
                  <Icon className="size-[26px] flex-none text-sage" />
                  <div>
                    <p className="font-semibold">{title}</p>
                    {text && <p className="text-sm text-mist-400">{text}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )
    }

    default:
      // The barbershop's own section types are not shown in the shop.
      return null
  }
}

export function ShopSections({ sections }: { sections: StoreHomepageSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <Section key={section.id} section={section} />
      ))}
    </>
  )
}

/** The shop's home page before any shop section exists in the admin. */
export function DefaultShopHome() {
  const t = getT()
  const base = {
    surface: "shop" as const,
    subtitle: null,
    body: null,
    image_url: null,
    mobile_image_url: null,
    image_alt: null,
    secondary_cta: null,
  }
  const sections: StoreHomepageSection[] = [
    {
      ...base,
      id: "default-hero",
      key: "hero",
      type: "shop_hero",
      title: t.shop.name,
      cta: { label: t.shop.allProducts, url: "/products" },
      secondary_cta: { label: t.shop.onSale, url: "/products?sale=1" },
      settings: { product_source: { type: "newest" }, limit: 3 },
    },
    { ...base, id: "default-categories", key: "categories", type: "categories", title: null, cta: null, settings: {} },
    { ...base, id: "default-tabs", key: "products", type: "product_tabs", title: null, cta: null, settings: {} },
  ]
  return <ShopSections sections={sections} />
}
