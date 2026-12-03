"use client"

import clsx from "clsx"
import Image from "next/image"
import { useEffect, useId, useRef, useState } from "react"
import { useT } from "@/components/i18n/locale-provider"
import { ArrowIcon, ChevronDownIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"
import type { BrandTile, Department } from "@/lib/shop"

export type MenuLink = { label: string; href: string; newTab: boolean; highlight: boolean }

const BRANDS = "brands"
/** Time to cross from a department link into the open menu before it closes. */
const CLOSE_DELAY_MS = 160

const well =
  "bg-[radial-gradient(120%_90%_at_50%_18%,rgb(255_255_255/0.2),transparent_62%),linear-gradient(180deg,var(--color-well-top),var(--color-well-bottom))]"

/**
 * The shop's department row and its visual mega menu.
 *
 * A department opens on hover or click and stays open only while the pointer
 * is on its link or inside the menu; leaving both closes it after a short
 * moment, so the pointer can cross the gap between them. Escape and a click on
 * the dimmed page close it too.
 */
export function DepartmentMenu({
  departments,
  brandTiles,
  links,
}: {
  departments: Department[]
  brandTiles: BrandTile[]
  links: MenuLink[]
}) {
  const t = useT()
  const panelId = useId()
  const [open, setOpen] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelClose = () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }
  const closeSoon = () => {
    cancelClose()
    timer.current = setTimeout(() => setOpen(null), CLOSE_DELAY_MS)
  }
  const show = (id: string) => {
    cancelClose()
    setOpen(id)
  }
  const close = () => {
    cancelClose()
    setOpen(null)
  }

  useEffect(() => () => cancelClose(), [])

  useEffect(() => {
    if (!open) {
      return
    }
    // Only the ref and the state setter are used here, both stable.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return
      }
      if (timer.current) {
        clearTimeout(timer.current)
        timer.current = null
      }
      setOpen(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const current = departments.find((department) => department.id === open) ?? null
  const triggers = [
    ...departments.map((department) => ({ id: department.id, label: department.name })),
    ...(brandTiles.length ? [{ id: BRANDS, label: t.shop.brandsMenu }] : []),
  ]

  return (
    <nav aria-label={t.shop.departments} className="relative hidden lg:block">
      <div className="border-y border-ink-700 bg-ink-950">
        <ul className="container-shop flex flex-wrap items-center justify-center gap-x-9 text-[0.95rem] font-medium">
          {triggers.map((trigger) => {
            const expanded = open === trigger.id
            return (
              <li key={trigger.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={expanded ? panelId : undefined}
                  onClick={() => (expanded ? close() : show(trigger.id))}
                  onMouseEnter={() => show(trigger.id)}
                  onMouseLeave={closeSoon}
                  className={clsx(
                    "inline-flex h-[52px] items-center gap-1.5 border-b-2 transition",
                    expanded
                      ? "border-paper text-paper"
                      : "border-transparent text-mist-300 hover:text-paper"
                  )}
                >
                  {trigger.label}
                  <ChevronDownIcon
                    className={clsx("size-4 transition-transform", expanded && "rotate-180")}
                  />
                </button>
              </li>
            )
          })}
          {links.map((link) => (
            <li key={link.href + link.label}>
              <Link
                href={link.href}
                {...(link.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={clsx(
                  "inline-flex h-[52px] items-center transition hover:text-paper",
                  link.highlight ? "font-semibold text-sage" : "text-mist-300"
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {open && (
        <>
          {/* The page behind the menu dims; a click on it closes the menu. */}
          <div aria-hidden="true" onClick={close} className="fixed inset-0 -z-10 bg-black/55" />
          <div
            id={panelId}
            onMouseEnter={cancelClose}
            onMouseLeave={closeSoon}
            className="absolute inset-x-0 top-full border-b border-ink-700 bg-ink-900 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.85)] animate-pop"
          >
            {current ? (
              <DepartmentPanel department={current} onNavigate={close} />
            ) : (
              <BrandsPanel brands={brandTiles} onNavigate={close} />
            )}
          </div>
        </>
      )}
    </nav>
  )
}

function DepartmentPanel({
  department,
  onNavigate,
}: {
  department: Department
  onNavigate: () => void
}) {
  const t = useT()
  return (
    <div className="container-shop grid grid-cols-[13rem_minmax(0,1fr)_18.5rem] gap-12 pb-10 pt-9">
      <div>
        <p className="mb-3.5 text-xs font-semibold tracking-[0.18em] text-mist-400">
          {t.shop.byCategory}
        </p>
        <ul className="mb-8 flex flex-col gap-2.5">
          {department.tiles.map((tile) => (
            <li key={tile.id}>
              <Link
                href={tile.href}
                onClick={onNavigate}
                className="text-[0.95rem] text-mist-200 hover:text-paper"
              >
                {tile.name}
              </Link>
            </li>
          ))}
        </ul>
        {department.brands.length > 0 && (
          <>
            <p className="mb-3.5 text-xs font-semibold tracking-[0.18em] text-mist-400">
              {t.shop.byBrand}
            </p>
            <ul className="flex flex-col gap-2.5">
              {department.brands.map((brand) => (
                <li key={brand.href}>
                  <Link
                    href={brand.href}
                    onClick={onNavigate}
                    className="text-[0.95rem] text-mist-200 hover:text-paper"
                  >
                    <bdi>{brand.name}</bdi>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div>
        <div className="mb-[18px] flex items-baseline justify-between gap-4">
          <p className="font-serif text-3xl font-medium">{department.name}</p>
          <Link
            href={department.href}
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 text-sm text-mist-300 hover:text-paper"
          >
            {t.shop.allInDepartment}
            <ArrowIcon className="size-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-4 gap-4">
          {department.tiles.slice(0, 4).map((tile) => (
            <li key={tile.id}>
              <Link href={tile.href} onClick={onNavigate} className="group/tile block text-paper">
                <span className={clsx("relative block aspect-[4/5] overflow-hidden", well)}>
                  {tile.image && (
                    <Image
                      src={tile.image}
                      alt=""
                      fill
                      sizes="14rem"
                      className="object-contain p-[11%] transition duration-500 group-hover/tile:scale-[1.04]"
                    />
                  )}
                </span>
                <span className="mt-3 block text-[0.95rem] font-semibold">{tile.name}</span>
                {tile.from && <span className="block text-[0.8rem] text-mist-400">{tile.from}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {department.promo ? (
        <Link
          href={department.promo.href}
          onClick={onNavigate}
          className="flex flex-col border border-ink-600 bg-ink-950 text-paper transition hover:border-ink-500"
        >
          <span className="relative block h-56 bg-[radial-gradient(70%_60%_at_50%_40%,rgb(255_255_255/0.12),transparent_72%)] bg-ink-850">
            {department.promo.image && (
              <Image
                src={department.promo.image}
                alt=""
                fill
                sizes="18rem"
                className="object-contain p-[9%]"
              />
            )}
            <span className="absolute start-3.5 top-3.5 bg-sage px-2.5 py-0.5 text-xs font-bold text-ink-950">
              {department.promo.label === "bestSeller" ? t.shop.bestSeller : t.shop.featured}
            </span>
          </span>
          <span className="block p-5">
            <span className="block text-[0.95rem] font-semibold leading-snug">
              {department.promo.title}
            </span>
            {department.promo.price && (
              <bdi dir="ltr" className="mt-1.5 block text-start text-lg font-bold">
                {department.promo.price}
              </bdi>
            )}
            <span className="mt-3.5 inline-flex items-center gap-1.5 border-b border-ink-500 pb-0.5 text-sm text-mist-200">
              {t.shop.toProduct}
              <ArrowIcon className="size-4" />
            </span>
          </span>
        </Link>
      ) : (
        <span />
      )}
    </div>
  )
}

function BrandsPanel({ brands, onNavigate }: { brands: BrandTile[]; onNavigate: () => void }) {
  const t = useT()
  return (
    <div className="container-shop pb-10 pt-9">
      <div className="mb-[18px] flex items-baseline justify-between gap-4">
        <p className="font-serif text-3xl font-medium">{t.shop.brandsTitle}</p>
        <Link
          href="/brands"
          onClick={onNavigate}
          className="inline-flex items-center gap-1.5 text-sm text-mist-300 hover:text-paper"
        >
          {t.shop.allBrands}
          <ArrowIcon className="size-4" />
        </Link>
      </div>
      <ul className="grid grid-cols-4 gap-px border border-ink-700 bg-ink-700">
        {brands.map((brand) => (
          <li key={brand.href}>
            <Link
              href={brand.href}
              onClick={onNavigate}
              className="flex h-full items-center gap-4 bg-ink-900 p-4 text-paper hover:bg-ink-850"
            >
              <span className={clsx("relative block size-[76px] flex-none", well)}>
                {brand.image && (
                  <Image src={brand.image} alt="" fill sizes="76px" className="object-contain p-2" />
                )}
              </span>
              <span className="min-w-0">
                <bdi className="block font-serif text-xl font-medium">{brand.name}</bdi>
                {brand.text && (
                  <span className="line-clamp-2 block text-[0.8rem] text-mist-400">{brand.text}</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
