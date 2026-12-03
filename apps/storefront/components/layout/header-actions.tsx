"use client"

import { Link } from "@/components/ui/link"
import { LiveSearch } from "@/components/search/live-search"
import { useEffect, useState } from "react"
import { useCart } from "@/components/cart/cart-context"
import { CartIcon, CloseIcon, SearchIcon, UserIcon } from "@/components/ui/icons"
import { useT } from "@/components/i18n/locale-provider"

const iconButton =
  "relative inline-flex size-11 items-center justify-center rounded-md text-mist-200 " +
  "transition hover:bg-white/5 hover:text-paper"

/** Search, account and cart, at the end of the header. */
export function HeaderActions() {
  const t = useT()
  const { count } = useCart()
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    if (!searchOpen) {
      return
    }
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSearchOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [searchOpen])

  return (
    <>
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          // On phones the search field lives in the menu.
          className={`${iconButton} max-sm:hidden`}
          aria-label={t.nav.search}
          aria-expanded={searchOpen}
          aria-controls="site-search"
          onClick={() => setSearchOpen((open) => !open)}
        >
          {searchOpen ? <CloseIcon /> : <SearchIcon />}
        </button>
        <Link
          href="/account"
          className={`${iconButton} max-sm:hidden`}
          aria-label={t.nav.account}
        >
          <UserIcon />
        </Link>
        <Link
          href="/cart"
          className={iconButton}
          aria-label={count ? t.nav.cartWithCount(count) : t.nav.cart}
        >
          <CartIcon />
          {!!count && (
            <span
              aria-hidden="true"
              className="absolute end-1 top-1 flex min-w-5 items-center justify-center rounded-full bg-paper px-1 text-[0.7rem] font-bold leading-5 text-ink-950"
            >
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      </div>

      {searchOpen && (
        <div
          id="site-search"
          className="absolute inset-x-0 top-full border-b border-ink-600 bg-ink-900/98 backdrop-blur animate-fade"
        >
          <div className="container-site py-4">
            <div className="max-w-3xl">
              <LiveSearch
                id="site-search-input"
                layout="inline"
                label={t.nav.search}
                placeholder={t.nav.searchPlaceholder}
                autoFocus
                onNavigate={() => setSearchOpen(false)}
                formClassName="flex items-center gap-3"
                inputClassName="h-11 w-full bg-transparent text-lg text-paper placeholder:text-mist-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
