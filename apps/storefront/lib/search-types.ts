/** Shared by the live search route (lib/search.ts) and the search box. */

/** Fewer characters than this return nothing: too many matches to be useful. */
export const MIN_SEARCH_LENGTH = 3

/** Longer queries are cut to this many characters. */
export const MAX_SEARCH_LENGTH = 60

export type LiveSearchResult = {
  q: string
  /** All matching products, of which `products` shows the first few. */
  count: number
  products: {
    id: string
    title: string
    brand: string | null
    href: string
    image: string | null
    price: string | null
    originalPrice: string | null
  }[]
  categories: { id: string; name: string; href: string }[]
  brands: { name: string; href: string }[]
  pages: { title: string; href: string }[]
}
