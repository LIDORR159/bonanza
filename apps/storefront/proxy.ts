import { NextResponse, type NextRequest } from "next/server"
import { STORE_PAGES } from "./lib/store-pages"

/**
 * Sends each request to the right half of the storefront.
 *
 * The barbershop site and the shop are one Next.js app. The shop's pages live
 * under `app/[locale]/shop`, with their own header and footer. When the shop
 * has its own address (SHOP_URL), every request to that address is served
 * from the shop's pages, and store addresses on the site's address are sent
 * there. Without one, the shop's home page is /shop and the store pages keep
 * their usual addresses (/products, /cart, …) on the site's address.
 *
 * SHOP_URL is read when the server runs, so one built image serves any
 * address. Hebrew has no language prefix; English and Arabic keep theirs.
 */

const SHOP_HOME = /^\/shop(?=\/|$)/
const LANGUAGE = /^\/(en|ar)(?=\/|$)/

export function proxy(request: NextRequest) {
  const shopUrl = (process.env.SHOP_URL || "").replace(/\/$/, "")
  const shopHost = shopUrl ? new URL(shopUrl).host : ""
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]!
    .trim()
  const { pathname, search } = request.nextUrl

  const language = LANGUAGE.exec(pathname)?.[1] ?? null
  const rest = language ? pathname.slice(language.length + 1) || "/" : pathname
  const internal = (path: string) => {
    const target = request.nextUrl.clone()
    target.pathname = `/${language ?? "he"}/shop${path === "/" ? "" : path}`
    return target
  }

  // On the shop's own address every page is a shop page.
  if (shopHost && host === shopHost) {
    if (SHOP_HOME.test(rest)) {
      // /shop/products on the shop's address is just /products.
      const target = request.nextUrl.clone()
      const stripped = rest.replace(SHOP_HOME, "") || "/"
      target.pathname = language ? `/${language}${stripped === "/" ? "" : stripped}` : stripped
      return NextResponse.redirect(target, 307)
    }
    return NextResponse.rewrite(internal(rest))
  }

  const isShopAddress = SHOP_HOME.test(rest) || STORE_PAGES.test(rest)
  if (!isShopAddress) {
    return NextResponse.next()
  }

  // The shop has its own address: send store addresses there.
  if (shopHost) {
    const path = rest.replace(SHOP_HOME, "") || "/"
    const prefix = language ? `/${language}` : ""
    const target = prefix && path === "/" ? prefix : `${prefix}${path}`
    return NextResponse.redirect(`${shopUrl}${target}${search}`, 307)
  }

  // No separate address: store pages are served here, with the shop's look.
  if (STORE_PAGES.test(rest)) {
    return NextResponse.rewrite(internal(rest))
  }
  return NextResponse.next()
}

export const config = {
  // Pages only: not route handlers, build output, images or other files.
  matcher: ["/((?!api/|_next/|brand/|home/|favicon|icon|apple-icon|manifest|robots|sitemap|.*\\.[a-z0-9]+$).*)"],
}
