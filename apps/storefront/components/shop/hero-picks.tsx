"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { useT } from "@/components/i18n/locale-provider"
import { ArrowIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"

export type HeroPick = {
  id: string
  title: string
  brand: string | null
  price: string | null
  image: string | null
  href: string
  text: string | null
}

const well =
  "bg-[radial-gradient(120%_90%_at_50%_18%,rgb(255_255_255/0.2),transparent_62%),linear-gradient(180deg,var(--color-well-top),var(--color-well-bottom))]"

/**
 * Three picked products in a row beside the hero's buttons: the cut-out
 * picture alone, drifting gently, with the name below. Hovering one (or
 * reaching it with the keyboard) opens a card above it with a larger picture,
 * a short description and the price; a click on either opens the product.
 * Wide screens only: the row is hidden on phones.
 */
export function HeroPicks({ picks }: { picks: HeroPick[] }) {
  const t = useT()
  const [open, setOpen] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancel = () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }
  const enter = (id: string) => {
    cancel()
    setOpen(id)
  }
  // A short delay lets the pointer cross from the product into its card.
  const leave = () => {
    cancel()
    timer.current = setTimeout(() => setOpen(null), 140)
  }
  useEffect(() => () => cancel(), [])

  return (
    <ul aria-label={t.shop.picks} className="hidden items-start gap-7 lg:flex">
      {picks.map((pick, index) => {
        const isOpen = open === pick.id
        return (
          <li
            key={pick.id}
            className="relative"
            onMouseEnter={() => enter(pick.id)}
            onMouseLeave={leave}
          >
            <Link
              href={pick.href}
              onFocus={() => enter(pick.id)}
              onBlur={leave}
              className="flex w-[8.5rem] flex-col items-center rounded-sm text-center text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
            >
              {/* The product alone, drifting; each one on its own beat. */}
              <span
                className="block animate-float"
                style={{ animationDelay: `${index * -1.8}s` }}
              >
                <span
                  className={
                    "relative block size-[6.5rem] transition-transform duration-300 " +
                    (isOpen ? "scale-110" : "")
                  }
                >
                  {pick.image && (
                    <Image
                      src={pick.image}
                      alt=""
                      fill
                      sizes="104px"
                      className="object-contain drop-shadow-[0_14px_12px_rgb(0_0_0/0.6)]"
                    />
                  )}
                </span>
              </span>
              <span
                className={
                  "mt-2.5 line-clamp-2 text-[0.8rem] font-medium leading-snug transition-colors " +
                  (isOpen ? "text-paper" : "text-mist-200")
                }
              >
                {pick.title}
              </span>
            </Link>

            {isOpen && (
              <Link
                href={pick.href}
                tabIndex={-1}
                aria-hidden="true"
                className="absolute bottom-[calc(100%+14px)] end-0 z-10 block w-[17.5rem] border border-ink-600 bg-ink-900 text-paper shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)] animate-pop"
              >
                <span className={`relative block h-[150px] ${well}`}>
                  {pick.image && (
                    <Image src={pick.image} alt="" fill sizes="280px" className="object-contain p-3" />
                  )}
                </span>
                <span className="block px-4 pb-4 pt-3.5">
                  {pick.brand && (
                    <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-sage">
                      <bdi>{pick.brand}</bdi>
                    </span>
                  )}
                  <span className="mt-0.5 block text-[0.95rem] font-semibold leading-snug">
                    {pick.title}
                  </span>
                  {pick.text && (
                    <span className="mt-1.5 line-clamp-3 block text-[0.85rem] leading-relaxed text-mist-300">
                      {pick.text}
                    </span>
                  )}
                  <span className="mt-3 flex items-center justify-between">
                    {pick.price && (
                      <bdi dir="ltr" className="text-[1.05rem] font-bold">
                        {pick.price}
                      </bdi>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-[0.8rem] text-mist-200">
                      {t.shop.toProduct}
                      <ArrowIcon className="size-[15px]" />
                    </span>
                  </span>
                </span>
                {/* The card's pointer, aimed at the product below it. */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[7px] end-[62px] size-3 rotate-45 border-b border-r border-ink-600 bg-ink-900"
                />
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
