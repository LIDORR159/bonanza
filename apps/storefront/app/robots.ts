import type { MetadataRoute } from "next"
import { ALLOW_INDEXING, SHOP_URL, SITE_URL } from "@/lib/config"
import { isShopRequest } from "@/lib/shop"

// Answered per request: the address and indexing switch come from the
// environment the server runs in, not from the build.
export const dynamic = "force-dynamic"

export default async function robots(): Promise<MetadataRoute.Robots> {
  // On a temporary URL nothing should be indexed at all.
  if (!ALLOW_INDEXING) {
    return { rules: [{ userAgent: "*", disallow: "/" }] }
  }
  // The shop's own address has its own sitemap, listing the store's pages.
  const base = (await isShopRequest()) ? SHOP_URL : SITE_URL
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/cart", "/checkout", "/account", "/order", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
