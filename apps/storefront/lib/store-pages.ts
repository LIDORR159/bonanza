/**
 * The store's pages, by path without the language prefix. They belong to the
 * shop: proxy.ts serves them from it, and links to them from the barbershop
 * site go to the shop's address.
 */
export const STORE_PAGES = /^\/(?:products|categories|brands|cart|checkout|account|order)(?:[/?#]|$)/

/**
 * Where a link on the barbershop site leads, given the shop's own address
 * (null when the shop has none and is served under /shop). `localized` is a
 * path already in the page's language, such as `/en/products`.
 *
 * - `/shop` is the shop's home page: the root of the shop's address.
 * - Store pages (`/products`, `/cart`, …) move to the shop's address as they are.
 * - Everything else stays on the site.
 */
export function storeHref(
  localized: string,
  shop: string | null,
  split: (href: string) => { locale: string; rest: string },
  prefix: (locale: string, path: string) => string
): string {
  if (!shop || !localized.startsWith("/")) {
    return localized
  }
  const { locale, rest } = split(localized)
  const home = /^\/shop(?=$|[/?#])/.exec(rest)
  if (home) {
    const after = rest.slice(home[0].length)
    return `${shop}${prefix(locale, after.startsWith("/") ? after : `/${after}`)}`
  }
  return STORE_PAGES.test(rest) ? `${shop}${localized}` : localized
}
