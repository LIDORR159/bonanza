import type { ReactNode } from "react"
import { AnnouncementBar } from "@/components/layout/announcement-bar"
import { FloatingActions } from "@/components/layout/floating-actions"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { ShopAddress } from "@/components/i18n/shop-address"
import { SHOP_URL } from "@/lib/config"
import { withLocale } from "@/lib/i18n/server"
import { getBanners, getNavigation, getSettings } from "@/lib/medusa/content"

type Props = { children: ReactNode; params: Promise<{ locale: string }> }

/** The barbershop site: its header, footer and floating buttons. */
export default withLocale(async function SiteLayout({ children }: Props) {
  const [navigation, settings, announcements] = await Promise.all([
    getNavigation(),
    getSettings(),
    getBanners("announcement"),
  ])
  return (
    // Store links on the site lead straight to the shop's own address.
    <ShopAddress url={SHOP_URL || null}>
      <AnnouncementBar banner={announcements[0]} />
      <Header navigation={navigation.header} settings={settings} />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        {children}
      </main>
      <Footer navigation={navigation.footer} settings={settings} />
      <FloatingActions settings={settings} />
    </ShopAddress>
  )
})
