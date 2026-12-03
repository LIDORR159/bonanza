import type { Metadata } from "next"
import { DefaultShopHome, ShopSections } from "@/components/shop/shop-sections"
import { alternates, getT, withLocale } from "@/lib/i18n/server"
import { getHomepageSections } from "@/lib/medusa/content"
import { shopHomePath } from "@/lib/shop"

// Next.js reads this export without running the file, so it has to be a
// literal. Keep it equal to REVALIDATE_SECONDS in lib/config.ts.
export const revalidate = 300

export const generateMetadata = withLocale((): Metadata => {
  const t = getT()
  return {
    // The layout's template would add the shop's name a second time.
    title: { absolute: t.shop.name },
    alternates: alternates(shopHomePath()),
  }
})

/** The shop's home page, built from the shop's sections in the admin. */
export default withLocale(async function ShopHomePage() {
  const sections = await getHomepageSections("shop")
  return sections.length ? <ShopSections sections={sections} /> : <DefaultShopHome />
})
