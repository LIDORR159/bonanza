import "server-only"
import { headers } from "next/headers"
import { SHOP_URL, SITE_URL } from "./config"
import { formatPrice } from "./format"
import { localePath } from "./i18n"
import { getLocale } from "./i18n/server"
import { getTagId, searchCatalog, type CatalogItem } from "./medusa/catalog"
import { listCategories, type Category } from "./medusa/categories"
import { listBrands } from "./medusa/content"

/**
 * The shop: its addresses, and the department menu built from the product
 * categories. The shop is served on its own address when SHOP_URL is set and
 * under /shop on the site's address otherwise; proxy.ts does the routing.
 */

// ── Links between the barbershop site and the shop ──────────────────────────

/** The shop's home page, as a path on the address the shop is served from. */
export function shopHomePath(): string {
  return SHOP_URL ? "/" : "/shop"
}

/** A shop page, linked from the barbershop site. */
export function shopUrl(path: string): string {
  const localized = localePath(getLocale(), path === "/" ? shopHomePath() : path)
  if (!SHOP_URL) {
    return localized
  }
  return localized === "/" ? SHOP_URL : `${SHOP_URL}${localized}`
}

/** A barbershop-site page, linked from the shop. */
export function siteUrl(path: string): string {
  const localized = localePath(getLocale(), path)
  return SHOP_URL ? `${SITE_URL}${localized === "/" ? "" : localized}` || SITE_URL : localized
}

/**
 * A link entered in the admin, as shown in the shop. `site:/path` leads to the
 * barbershop site; anything else is a shop path or a full address.
 */
export function shopContentLink(url: string): string {
  return url.startsWith("site:") ? siteUrl(url.slice(5) || "/") : url
}

/**
 * Whether the request being answered came to the shop's own address. Used by
 * routes that every address shares, such as the sitemap and robots.txt.
 */
export async function isShopRequest(): Promise<boolean> {
  if (!SHOP_URL) {
    return false
  }
  const list = await headers()
  const host = (list.get("x-forwarded-host") ?? list.get("host") ?? "").split(",")[0]!.trim()
  return host === new URL(SHOP_URL).host
}

// ── Departments: the top-level categories and what sits under them ──────────

export type DepartmentTile = {
  id: string
  name: string
  href: string
  image: string | null
  /** "From ₪389", or null when the category has no priced product yet. */
  from: string | null
}

export type DepartmentPromo = {
  title: string
  href: string
  image: string | null
  price: string | null
  /** Shown on the card: "best seller" or "featured". */
  label: "bestSeller" | "featured"
}

export type Department = {
  id: string
  name: string
  href: string
  tiles: DepartmentTile[]
  brands: { name: string; href: string }[]
  promo: DepartmentPromo | null
}

export type BrandTile = {
  name: string
  href: string
  text: string | null
  image: string | null
}

const byRank = (a: Category, b: Category) => (a.rank ?? 0) - (b.rank ?? 0)

async function categoryTile(category: Category, fromLabel: (price: string) => string) {
  // One search per category gives both a stand-in picture and the lowest price.
  const result = await searchCatalog({
    categoryId: category.id,
    pageSize: 1,
    sort: "newest",
    withFacets: true,
  })
  const menuImage = category.metadata?.menu_image
  const lowest = result.facets.price?.min
  return {
    id: category.id,
    name: category.name,
    href: `/categories/${category.handle}`,
    image: typeof menuImage === "string" && menuImage ? menuImage : (result.items[0]?.thumbnail ?? null),
    from: lowest != null ? fromLabel(formatPrice(lowest)) : null,
  } satisfies DepartmentTile
}

const toPromo = (item: CatalogItem | undefined, label: DepartmentPromo["label"]) =>
  item
    ? {
        title: item.title,
        href: `/products/${item.handle}`,
        image: item.thumbnail,
        price: item.price != null ? formatPrice(item.price) : null,
        label,
      }
    : null

/**
 * The departments of the mega menu: each top-level category, with its
 * sub-categories as picture tiles, the brands found in it, and one product to
 * feature (tagged best-seller, else featured, else the newest).
 */
export async function getDepartments(fromLabel: (price: string) => string): Promise<Department[]> {
  const [categories, brands, bestSellerTag, featuredTag] = await Promise.all([
    listCategories(),
    listBrands(),
    getTagId("best-seller"),
    getTagId("featured"),
  ])
  const brandNames = new Map(brands.map((brand) => [brand.handle, brand.name]))
  const tops = categories.filter((category) => !category.parent_category_id).sort(byRank)

  return Promise.all(
    tops.map(async (top) => {
      const children = categories
        .filter((category) => category.parent_category_id === top.id)
        .sort(byRank)
      const [tiles, overview, bestSeller, featured] = await Promise.all([
        Promise.all((children.length ? children : [top]).map((c) => categoryTile(c, fromLabel))),
        searchCatalog({ categoryId: top.id, pageSize: 1, sort: "newest", withFacets: true }),
        bestSellerTag
          ? searchCatalog({ categoryId: top.id, tagId: bestSellerTag, pageSize: 1 })
          : null,
        featuredTag ? searchCatalog({ categoryId: top.id, tagId: featuredTag, pageSize: 1 }) : null,
      ])
      return {
        id: top.id,
        name: top.name,
        href: `/categories/${top.handle}`,
        tiles,
        brands: overview.facets.brands
          .filter((facet) => brandNames.has(facet.value))
          .slice(0, 6)
          .map((facet) => ({ name: brandNames.get(facet.value)!, href: `/brands/${facet.value}` })),
        promo:
          toPromo(bestSeller?.items[0], "bestSeller") ??
          toPromo(featured?.items[0], "featured") ??
          toPromo(overview.items[0], "featured"),
      } satisfies Department
    })
  )
}

/** Featured brands, each with a product picture to stand for it. */
export async function getBrandTiles(limit = 8): Promise<BrandTile[]> {
  const brands = (await listBrands({ featured: true })).slice(0, limit)
  return Promise.all(
    brands.map(async (brand) => {
      const sample = brand.logo_url
        ? null
        : await searchCatalog({ brandId: brand.id, pageSize: 1, sort: "newest" })
      return {
        name: brand.name,
        href: `/brands/${brand.handle}`,
        text: brand.description,
        image: brand.logo_url ?? sample?.items[0]?.thumbnail ?? null,
      }
    })
  )
}
