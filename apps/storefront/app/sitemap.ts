import type { MetadataRoute } from "next"
import { SHOP_URL, SITE_URL } from "@/lib/config"
import { alternatePaths } from "@/lib/i18n"
import { listCategories } from "@/lib/medusa/categories"
import { listBrands, listPages } from "@/lib/medusa/content"
import { listProductHandles } from "@/lib/medusa/products"
import { isShopRequest } from "@/lib/shop"

// Answered per request: the site address and indexing switch come from the
// environment the server runs in, not from the build.
export const dynamic = "force-dynamic"

/**
 * Each address lists its own pages. With the shop on its own address, the
 * shop's sitemap holds the store (home, catalog, categories, brands, products)
 * and the site's holds the barbershop's pages; without one, a single sitemap
 * holds both, with the shop's home page at /shop.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const onShop = await isShopRequest()
  const withSite = !onShop
  const withStore = onShop || !SHOP_URL
  const [products, categories, brands, pages] = await Promise.all([
    withStore ? listProductHandles() : [],
    withStore ? listCategories() : [],
    withStore ? listBrands() : [],
    withSite ? listPages() : [],
  ])
  type Entry = Omit<MetadataRoute.Sitemap[number], "url"> & { path: string }
  const entries: Entry[] = [
    ...(withSite
      ? [
          { path: "/", changeFrequency: "daily" as const, priority: 1 },
          { path: "/gallery", changeFrequency: "weekly" as const, priority: 0.7 },
        ]
      : []),
    ...(withStore
      ? [
          { path: onShop ? "/" : "/shop", changeFrequency: "daily" as const, priority: 1 },
          { path: "/products", changeFrequency: "daily" as const, priority: 0.9 },
          { path: "/brands", changeFrequency: "weekly" as const, priority: 0.5 },
        ]
      : []),
    ...categories
      // The admin's SEO panel can keep a category out of the sitemap.
      .filter((category) => category.metadata?.seo_exclude_from_sitemap !== "true")
      .map((category) => ({
        path: `/categories/${category.handle}`,
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
    ...brands.map((brand) => ({
      path: `/brands/${brand.handle}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...products.map((product) => ({
      path: `/products/${product.handle}`,
      lastModified: new Date(product.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    // Pages can be kept out of the sitemap from the admin.
    ...pages
      .filter((page) => page.include_in_sitemap)
      .map((page) => ({
        path: `/${page.slug}`,
        lastModified: new Date(page.updated_at),
        changeFrequency: "monthly" as const,
        priority: 0.4,
      })),
  ]

  // One entry per page, in Hebrew, naming its English and Arabic versions.
  const base = onShop ? SHOP_URL : SITE_URL
  const absolute = (path: string) => `${base}${path === "/" ? "" : path}` || base
  return entries.map(({ path, ...entry }) => ({
    ...entry,
    url: absolute(path),
    alternates: {
      languages: Object.fromEntries(
        Object.entries(alternatePaths(path)).map(([locale, localized]) => [
          locale,
          absolute(localized),
        ])
      ),
    },
  }))
}
