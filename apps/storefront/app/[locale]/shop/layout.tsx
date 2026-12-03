import type { Metadata } from "next"
import type { ReactNode } from "react"
import { FloatingActions } from "@/components/layout/floating-actions"
import { ShopFooter } from "@/components/shop/shop-footer"
import { ShopHeader } from "@/components/shop/shop-header"
import { SHOP_BASE_URL } from "@/lib/config"
import { getT, withLocale } from "@/lib/i18n/server"
import { getNavigation, getSettings } from "@/lib/medusa/content"

type Props = { children: ReactNode; params: Promise<{ locale: string }> }

export const generateMetadata = withLocale(async function generateMetadata(): Promise<Metadata> {
  const t = getT()
  return {
    // Canonical and alternate addresses resolve against the shop's own address.
    metadataBase: new URL(SHOP_BASE_URL),
    title: { default: t.shop.name, template: `%s | ${t.shop.name}` },
    applicationName: t.shop.name,
    openGraph: { siteName: t.shop.name },
    icons: {
      icon: "/brand/shop-icon-192.png",
      apple: "/brand/shop-apple-icon.png",
    },
  }
})

/** The shop (BONANZA SHOP): its header, footer and floating buttons. */
export default withLocale(async function ShopLayout({ children }: Props) {
  const [navigation, settings] = await Promise.all([getNavigation(), getSettings()])
  return (
    <>
      <ShopHeader settings={settings} links={navigation.shop_header ?? []} />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        {children}
      </main>
      <ShopFooter settings={settings} columns={navigation.shop_footer ?? []} />
      <FloatingActions settings={settings} variant="shop" />
    </>
  )
})
