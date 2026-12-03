import { describe, expect, it } from "vitest"
import { catalogHref, hasActiveFilters, parseCatalogParams } from "./catalog-params"
import { STORE_PAGES } from "./store-pages"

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
