import type { StoreNavigationItem, StoreSiteSettings } from "@bonanza/types"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { LiveSearch } from "@/components/search/live-search"
import { UserIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"
import { getT } from "@/lib/i18n/server"
import { getBrandTiles, getDepartments, shopContentLink, shopHomePath, siteUrl } from "@/lib/shop"
import { DepartmentMenu, type MenuLink } from "./department-menu"
import { ShopCartLink } from "./shop-cart-link"
import { ShopLogo } from "./shop-logo"
import { ShopMobileMenu } from "./shop-mobile-menu"

/**
 * The shop's header: a sage top bar, then search, the shop's logo in the
 * middle and the account and cart, then the department row with the visual
 * mega menu. On phones it folds into one row with a full-screen menu.
 */
export async function ShopHeader({
  settings,
  links,
}: {
  settings: StoreSiteSettings
  /** The `shop_header` menu: links shown after the departments. */
  links: StoreNavigationItem[]
}) {
  const t = getT()
  const [departments, brandTiles] = await Promise.all([
    getDepartments(t.shop.from),
    getBrandTiles(),
  ])
  const menuLinks: MenuLink[] = links.map((item) => {
    const url = shopContentLink(item.url)
    return {
      label: item.label,
      href: url,
      newTab: item.open_in_new_tab,
      // The sale link stands out, as in the design.
      highlight: /[?&]sale=1\b/.test(url),
    }
  })
  const home = shopHomePath()
  const site = siteUrl("/")

  return (
    <header className="relative z-40 bg-ink-950">
      {/* On phones both links live in the menu, so the bar shows only an announcement. */}
      <div className={`bg-sage-deep text-ink-950 ${settings.shop_announcement ? "" : "max-lg:hidden"}`}>
        <div className="container-shop flex min-h-9 flex-wrap items-center justify-center gap-x-6 gap-y-1 py-1.5 text-[0.8rem] font-medium lg:justify-between">
          <a href={site} className="hidden items-center gap-1.5 hover:underline lg:inline-flex">
            <span aria-hidden="true">›</span>
            {t.shop.backToSite}
          </a>
          {settings.shop_announcement && (
            <p className="text-center">{settings.shop_announcement}</p>
          )}
          {settings.booking_url ? (
            <a
              href={settings.booking_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden hover:underline lg:inline"
            >
              {t.booking.cta}
              <span className="sr-only"> ({t.booking.newTab})</span>
            </a>
          ) : (
            <span className="hidden lg:inline" />
          )}
        </div>
      </div>

      <div className="border-b border-ink-700 lg:border-b-0">
        <div className="container-shop grid min-h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 lg:min-h-[6.5rem] lg:gap-6">
          <div className="flex items-center">
            <ShopMobileMenu
              departments={departments}
              brandTiles={brandTiles}
              links={menuLinks}
              homeHref={home}
              siteHref={site}
            />
            <div className="hidden w-full max-w-xs lg:block">
              <LiveSearch
                id="shop-search"
                layout="dropdown"
                label={t.shop.searchShop}
                placeholder={t.shop.searchPlaceholder}
                formClassName="flex w-full items-center gap-2.5 border-b border-ink-500 py-2 focus-within:border-paper"
                inputClassName="min-w-0 flex-1 bg-transparent text-[0.95rem] text-paper placeholder:text-mist-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
            </div>
          </div>

          <ShopLogo
            href={home}
            label={`${t.shop.name}, ${t.common.home}`}
            className="h-11 w-auto lg:h-[70px]"
            priority
          />

          <div className="flex items-center justify-end gap-1 lg:gap-4">
            <LanguageSwitcher className="hidden xl:inline-flex" />
            <Link
              href="/account"
              aria-label={t.nav.account}
              className="inline-flex h-11 items-center gap-2 px-1.5 text-sm text-mist-200 transition hover:text-paper"
            >
              <UserIcon className="size-[22px]" />
              <span className="hidden lg:inline">{t.nav.account}</span>
            </Link>
            <span className="hidden lg:inline">
              <ShopCartLink />
            </span>
            <span className="lg:hidden">
              <ShopCartLink showLabel={false} />
            </span>
          </div>
        </div>
      </div>

      <DepartmentMenu departments={departments} brandTiles={brandTiles} links={menuLinks} />
    </header>
  )
}
