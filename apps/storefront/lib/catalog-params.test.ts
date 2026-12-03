import { describe, expect, it } from "vitest"
import { catalogHref, hasActiveFilters, parseCatalogParams } from "./catalog-params"
import { STORE_PAGES, storeHref } from "./store-pages"

describe("parseCatalogParams", () => {
  it("reads a product tag from the address", () => {
    expect(parseCatalogParams({ tag: "best-seller" }).tag).toBe("best-seller")
  })

  it("ignores a tag that is not a plain handle", () => {
    expect(parseCatalogParams({ tag: "best seller" }).tag).toBeUndefined()
    expect(parseCatalogParams({ tag: "<x>" }).tag).toBeUndefined()
    expect(parseCatalogParams({ tag: "a".repeat(65) }).tag).toBeUndefined()
  })

  it("counts a tag as an active filter", () => {
    expect(hasActiveFilters(parseCatalogParams({ tag: "featured" }))).toBe(true)
    expect(hasActiveFilters(parseCatalogParams({}))).toBe(false)
  })
})

describe("catalogHref", () => {
  it("keeps the tag when the sort or page changes, and drops it on request", () => {
    const parsed = parseCatalogParams({ tag: "best-seller", sort: "newest" })
    expect(catalogHref("/products", parsed, { page: "2" })).toBe(
      "/products?tag=best-seller&sort=newest&page=2"
    )
    expect(catalogHref("/products", parsed, { tag: null })).toBe("/products?sort=newest")
  })
})

describe("STORE_PAGES", () => {
  it("matches the store's pages and nothing else", () => {
    for (const path of ["/products", "/products?q=x", "/cart", "/account/login", "/order/1", "/brands"]) {
      expect(STORE_PAGES.test(path)).toBe(true)
    }
    for (const path of ["/", "/gallery", "/about", "/productsx", "/shop", "/academy"]) {
      expect(STORE_PAGES.test(path)).toBe(false)
    }
  })
})

describe("storeHref", () => {
  const SHOP = "https://shop.example.com"
  const split = (href: string) => {
    const match = /^\/(en|ar)(?=\/|$|\?|#)(.*)$/.exec(href)
    return match ? { locale: match[1]!, rest: match[2] || "/" } : { locale: "he", rest: href }
  }
  const prefix = (locale: string, path: string) =>
    locale === "he" ? path : path === "/" ? `/${locale}` : `/${locale}${path}`

  it("sends /shop to the root of the shop's address, in the page's language", () => {
    expect(storeHref("/shop", SHOP, split, prefix)).toBe(`${SHOP}/`)
    expect(storeHref("/en/shop", SHOP, split, prefix)).toBe(`${SHOP}/en`)
    expect(storeHref("/shop?x=1", SHOP, split, prefix)).toBe(`${SHOP}/?x=1`)
  })

  it("moves store pages to the shop's address and leaves the site's pages alone", () => {
    expect(storeHref("/products", SHOP, split, prefix)).toBe(`${SHOP}/products`)
    expect(storeHref("/en/cart", SHOP, split, prefix)).toBe(`${SHOP}/en/cart`)
    expect(storeHref("/gallery", SHOP, split, prefix)).toBe("/gallery")
    expect(storeHref("/shopping", SHOP, split, prefix)).toBe("/shopping")
  })

  it("changes nothing when the shop has no address of its own", () => {
    expect(storeHref("/shop", null, split, prefix)).toBe("/shop")
    expect(storeHref("/products", null, split, prefix)).toBe("/products")
  })
})
