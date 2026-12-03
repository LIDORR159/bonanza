import "server-only"
import { formatPrice } from "./format"
import { searchCatalog } from "./medusa/catalog"
import { listCategories } from "./medusa/categories"
import { listBrands, listPages } from "./medusa/content"
import {
  MAX_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
  type LiveSearchResult,
} from "./search-types"

/**
 * The live search under the search box: a few products with their picture and
 * price, then the categories, brands and pages whose names match. Products
 * come from the search index, where the last word matches as a prefix, so
 * results appear while a word is still being typed.
 */

export { MIN_SEARCH_LENGTH, type LiveSearchResult }

/** Lower case, without Hebrew vowel marks or Latin accents, for name matching. */
export const normalizeSearch = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0591-\u05c7]/g, "")
    .toLocaleLowerCase()
    .trim()

export async function liveSearch(query: string): Promise<LiveSearchResult> {
  const q = query.trim().slice(0, MAX_SEARCH_LENGTH)
  const empty: LiveSearchResult = { q, count: 0, products: [], categories: [], brands: [], pages: [] }
  if ([...q].length < MIN_SEARCH_LENGTH) {
    return empty
  }
  const needle = normalizeSearch(q)
  const matches = (text: string | null | undefined) => !!text && normalizeSearch(text).includes(needle)

  const [catalog, categories, brands, pages] = await Promise.all([
    searchCatalog({ q, pageSize: 5 }),
    listCategories(),
    listBrands(),
    listPages(),
  ])

  return {
    q,
    count: catalog.count,
    products: catalog.items.map((item) => ({
      id: item.id,
      title: item.title,
      brand: item.brandName,
      href: `/products/${item.handle}`,
      image: item.thumbnail,
      price: item.price != null ? formatPrice(item.price) : null,
      originalPrice:
        item.onSale && item.originalPrice != null ? formatPrice(item.originalPrice) : null,
    })),
    categories: categories
      .filter((category) => matches(category.name))
      .slice(0, 4)
      .map((category) => ({
        id: category.id,
        name: category.name,
        href: `/categories/${category.handle}`,
      })),
    brands: brands
      .filter((brand) => matches(brand.name))
      .slice(0, 4)
      .map((brand) => ({ name: brand.name, href: `/brands/${brand.handle}` })),
    pages: pages
      .filter((page) => matches(page.title))
      .slice(0, 3)
      .map((page) => ({ title: page.title, href: `/${page.slug}` })),
  }
}
