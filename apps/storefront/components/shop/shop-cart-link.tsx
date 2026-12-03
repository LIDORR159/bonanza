"use client"

import { useCart } from "@/components/cart/cart-context"
import { useT } from "@/components/i18n/locale-provider"
import { CartIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"

/** The cart link in the shop's header, with the number of items. */
export function ShopCartLink({ showLabel = true }: { showLabel?: boolean }) {
  const t = useT()
  const { count } = useCart()
  return (
    <Link
      href="/cart"
      aria-label={count ? t.nav.cartWithCount(count) : t.nav.cart}
      className="inline-flex h-11 items-center gap-2 px-1.5 text-sm text-mist-200 transition hover:text-paper"
    >
      <span className="relative">
        <CartIcon className="size-[22px]" />
        {/* On phones the count sits on the icon, beside it on wider screens. */}
        {!showLabel && !!count && (
          <span className="absolute -end-2 -top-2 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-sage px-1 text-[0.7rem] font-bold text-ink-950">
            {count}
          </span>
        )}
      </span>
      {showLabel && (
        <>
          <span>{t.shop.cart}</span>
          {!!count && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sage px-1.5 text-xs font-bold text-ink-950">
              {count}
            </span>
          )}
        </>
      )}
    </Link>
  )
}
