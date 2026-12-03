import type { StoreNavigationItem, StoreSiteSettings } from "@bonanza/types"
import { NewsletterForm } from "@/components/home/newsletter-form"
import { LockIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"
import { getT } from "@/lib/i18n/server"
import { shopContentLink } from "@/lib/shop"
import { ShopLogo } from "./shop-logo"

/**
 * The shop's footer: the newsletter, the shop's logo, the link columns set up
 * in the admin (the `shop_footer` menu, one column per top-level item) and
 * the closing line.
 */
export function ShopFooter({
  settings,
  columns,
}: {
  settings: StoreSiteSettings
  columns: StoreNavigationItem[]
}) {
  const t = getT()
  return (
    <footer className="mt-24 border-t border-ink-700 bg-ink-900">
      <div className="container-shop">
        {settings.newsletter_enabled && (
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-b border-ink-700 py-12">
            <h2 className="font-serif text-3xl font-medium">{t.shop.newsletterTitle}</h2>
            <div className="w-full max-w-lg">
              <NewsletterForm source="shop-footer" />
            </div>
          </div>
        )}

        <div className="grid gap-8 py-11 sm:grid-cols-2 lg:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))]">
          <div>
            <ShopLogo className="h-[72px] w-auto" />
            <p className="mt-4 max-w-60 text-sm leading-relaxed text-mist-400">
              {t.shop.footerTagline}
              {settings.address && (
                <>
                  {" "}
                  <span className="whitespace-pre-line">{settings.address}</span>
                </>
              )}
            </p>
          </div>
          {columns.map((column) => (
            <div key={column.id}>
              <h2 className="mb-3.5 text-sm font-semibold text-paper">{column.label}</h2>
              <ul className="space-y-2.5 text-sm text-mist-300">
                {column.children.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={shopContentLink(item.url)}
                      className="underline-offset-4 hover:text-paper hover:underline"
                      {...(item.open_in_new_tab
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Room at the bottom so the floating buttons never cover this line. */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-ink-700 pb-20 pt-5 text-xs text-mist-400 sm:flex-row sm:px-56 sm:pb-5">
          <p>{t.footer.rights(new Date().getFullYear())}</p>
          <p className="inline-flex items-center gap-1.5">
            <LockIcon className="size-4" />
            {t.footer.secureNote}
          </p>
        </div>
      </div>
    </footer>
  )
}
