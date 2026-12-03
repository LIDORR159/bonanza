"use client"

import NextLink from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, type ComponentProps } from "react"
import { useLocale } from "@/components/i18n/locale-provider"
import { useShopAddress } from "@/components/i18n/shop-address"
import { localePath, splitLocale } from "@/lib/i18n"
import { STORE_PAGES } from "@/lib/store-pages"

type Props = Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }

/**
 * `next/link` that keeps the visitor in their language: `/products` leads to
 * `/en/products` on an English page. Use it for every internal link. On the
 * barbershop site, links to store pages go to the shop's own address.
 */
export function Link({ href, ...props }: Props) {
  const toHref = useStorePath()
  return <NextLink href={toHref(href)} {...props} />
}

/** Turns a path into the page's language, on the shop's address when it is a store page. */
export function useStorePath(): (href: string) => string {
  const locale = useLocale()
  const shop = useShopAddress()
  return useCallback(
    (href: string) => {
      const localized = localePath(locale, href)
      if (shop && localized.startsWith("/") && STORE_PAGES.test(splitLocale(localized).rest)) {
        return `${shop}${localized}`
      }
      return localized
    },
    [locale, shop]
  )
}

/** `router.push` for a path that may lead to the shop's address, which needs a full page load. */
export function useStoreNavigate(): (href: string) => void {
  const router = useRouter()
  const toHref = useStorePath()
  return useCallback(
    (href: string) => {
      const target = toHref(href)
      if (/^https?:\/\//.test(target)) {
        window.location.assign(target)
      } else {
        router.push(target)
      }
    },
    [router, toHref]
  )
}
