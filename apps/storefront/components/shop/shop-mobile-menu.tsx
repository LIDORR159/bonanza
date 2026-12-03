"use client"

import clsx from "clsx"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useT } from "@/components/i18n/locale-provider"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { LiveSearch } from "@/components/search/live-search"
import { ArrowIcon, ChevronDownIcon, CloseIcon, MenuIcon, UserIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"
import { splitLocale } from "@/lib/i18n"
import type { BrandTile, Department } from "@/lib/shop"
import type { MenuLink } from "./department-menu"

const well =
  "bg-[radial-gradient(120%_90%_at_50%_18%,rgb(255_255_255/0.2),transparent_62%),linear-gradient(180deg,var(--color-well-top),var(--color-well-bottom))]"

/**
 * The shop's menu on phones: a full-screen panel with search, the departments
 * (each opening into picture tiles), the extra links, the account, the way
 * back to the barbershop site and the language switch.
 */
export function ShopMobileMenu({
  departments,
  brandTiles,
  links,
  homeHref,
  siteHref,
}: {
  departments: Department[]
  brandTiles: BrandTile[]
  links: MenuLink[]
  homeHref: string
  siteHref: string
}) {
  const t = useT()
  const pathname = splitLocale(usePathname()).rest
  const [openedOn, setOpenedOn] = useState<string | null>(null)
  const open = openedOn === pathname
  const [expanded, setExpanded] = useState<string | null>(departments[0]?.id ?? null)
  const panelId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const close = () => setOpenedOn(null)

  useEffect(() => {
    if (!open) {
      return
    }
    closeRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpenedOn(null)
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  const sections = [
    ...departments.map((department) => ({
      id: department.id,
      label: department.name,
      href: department.href,
      all: t.shop.allInDepartment,
      tiles: department.tiles.slice(0, 4).map((tile) => ({
        key: tile.id,
        name: tile.name,
        href: tile.href,
        image: tile.image,
      })),
    })),
    ...(brandTiles.length
      ? [
          {
            id: "brands",
            label: t.shop.brandsMenu,
            href: "/brands",
            all: t.shop.allBrands,
            tiles: brandTiles.slice(0, 4).map((brand) => ({
              key: brand.href,
              name: brand.name,
              href: brand.href,
              image: brand.image,
            })),
          },
        ]
      : []),
  ]

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={t.nav.openMenu}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpenedOn(pathname)}
        className="inline-flex size-11 items-center justify-center text-mist-200 hover:text-paper"
      >
        <MenuIcon />
      </button>

      {open &&
        createPortal(
          <div
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-label={t.shop.menu}
            className="fixed inset-0 z-50 flex flex-col bg-ink-950 animate-pop"
          >
            <div className="grid h-16 flex-none grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center border-b border-ink-700 px-2">
              <button
                ref={closeRef}
                type="button"
                aria-label={t.nav.closeMenu}
                onClick={close}
                className="inline-flex size-11 items-center justify-center text-mist-200 hover:text-paper"
              >
                <CloseIcon />
              </button>
              <Link href={homeHref} onClick={close} aria-label={t.shop.name}>
                <Image
                  src="/brand/shop-lockup-720.webp"
                  alt=""
                  width={720}
                  height={296}
                  unoptimized
                  className="h-10 w-auto"
                />
              </Link>
              <span />
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="mx-5 mb-1.5 mt-4">
                <LiveSearch
                  id="shop-mobile-search"
                  layout="inline"
                  label={t.shop.searchShop}
                  placeholder={t.shop.searchPlaceholder}
                  onNavigate={close}
                  formClassName="flex h-12 items-center gap-2.5 border border-ink-600 bg-ink-900 px-3.5 focus-within:border-paper"
                  inputClassName="h-11 w-full bg-transparent text-base text-paper placeholder:text-mist-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />
              </div>

              <nav aria-label={t.shop.departments} className="px-5">
                {sections.map((section) => {
                  const isOpen = expanded === section.id
                  return (
                    <div key={section.id} className="border-b border-ink-700">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpanded(isOpen ? null : section.id)}
                        className="flex h-[60px] w-full items-center justify-between font-serif text-[1.35rem] font-medium text-paper"
                      >
                        {section.label}
                        <ChevronDownIcon
                          className={clsx(
                            "size-[18px] text-mist-400 transition-transform",
                            isOpen && "rotate-180"
                          )}
                        />
                      </button>
                      {isOpen && (
                        <div className="pb-[18px] pt-0.5">
                          <ul className="grid grid-cols-2 gap-2.5">
                            {section.tiles.map((tile) => (
                              <li key={tile.key}>
                                <Link href={tile.href} onClick={close} className="block text-paper">
                                  <span className={clsx("relative block h-[118px]", well)}>
                                    {tile.image && (
                                      <Image
                                        src={tile.image}
                                        alt=""
                                        fill
                                        sizes="45vw"
                                        className="object-contain p-[10%]"
                                      />
                                    )}
                                  </span>
                                  <span className="mt-2 block text-sm font-semibold">
                                    <bdi>{tile.name}</bdi>
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                          <Link
                            href={section.href}
                            onClick={close}
                            className="mt-3.5 inline-flex items-center gap-1.5 text-sm text-mist-300"
                          >
                            {section.all}
                            <ArrowIcon className="size-4" />
                          </Link>
                        </div>
                      )}
                    </div>
                  )
                })}
                {links.map((link) => (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    onClick={close}
                    className={clsx(
                      "flex h-[52px] items-center border-b border-ink-700 text-base",
                      link.highlight ? "font-semibold text-sage" : "text-mist-200"
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className="flex flex-col gap-3.5 px-5 pb-7 pt-5">
                <Link
                  href="/account"
                  onClick={close}
                  className="inline-flex items-center gap-2.5 text-[0.95rem] text-mist-200"
                >
                  <UserIcon className="size-5" />
                  {t.nav.account}
                </Link>
                <a href={siteHref} className="inline-flex items-center gap-2.5 text-[0.95rem] text-mist-200">
                  <Image
                    src="/brand/shop-mark.webp"
                    alt=""
                    width={146}
                    height={160}
                    unoptimized
                    className="h-[22px] w-auto"
                  />
                  {t.shop.backToSite}
                </a>
                <LanguageSwitcher className="inline-flex self-end" />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
