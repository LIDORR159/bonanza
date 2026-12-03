"use client"

import Image from "next/image"
import { useState, useTransition } from "react"
import { useCart } from "@/components/cart/cart-context"
import { useT } from "@/components/i18n/locale-provider"
import { Link } from "@/components/ui/link"
import { addToCart } from "@/lib/medusa/cart"

export type Slide = {
  id: string
  title: string
  text: string | null
  price: string | null
  originalPrice: string | null
  image: string | null
  href: string
  /** Set when the product has a single variant and can go straight to the cart. */
  variantId: string | null
}

/**
 * Products one at a time: name, description, price and an add-to-cart button
 * beside a large picture, with previous and next controls. It never moves on
 * its own.
 */
export function ProductSlider({ label, slides }: { label: string | null; slides: Slide[] }) {
  const t = useT()
  const { setCount } = useCart()
  const [index, setIndex] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const slide = slides[index]!
  const go = (step: number) => {
    setMessage(null)
    setIndex((current) => (current + step + slides.length) % slides.length)
  }

  const add = (variantId: string) =>
    startTransition(async () => {
      const result = await addToCart({ variantId, quantity: 1 })
      if (result.ok) {
        setCount(result.count)
        setMessage(t.product.added)
      } else {
        setMessage(result.error)
      }
    })

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.shop.slider}
      className="border-b border-ink-700"
    >
      <div className="container-shop grid lg:grid-cols-2">
        <div
          aria-roledescription="slide"
          aria-label={t.shop.slideOf(index + 1, slides.length)}
          aria-live="polite"
          className="flex flex-col justify-center py-14 lg:py-16 lg:pe-16"
        >
          {label && (
            <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-sage">{label}</p>
          )}
          <h2 className="font-serif text-4xl font-medium leading-[1.12] lg:text-[3.25rem]">
            <Link href={slide.href} className="hover:text-white">
              {slide.title}
            </Link>
          </h2>
          {slide.text && (
            <p className="mt-4 max-w-[27rem] text-[1.05rem] leading-relaxed text-mist-300">
              {slide.text}
            </p>
          )}
          {slide.price && (
            <p className="mt-4 flex items-baseline gap-3">
              <bdi dir="ltr" className="text-2xl font-bold">
                {slide.price}
              </bdi>
              {slide.originalPrice && (
                <bdi dir="ltr" className="text-base text-mist-400 line-through">
                  {slide.originalPrice}
                </bdi>
              )}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {slide.variantId ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => add(slide.variantId!)}
                className="h-[52px] bg-paper px-8 text-[0.95rem] font-semibold text-ink-950 transition hover:bg-white disabled:opacity-60"
              >
                {pending ? t.product.adding : t.product.addToCart}
              </button>
            ) : (
              <Link
                href={slide.href}
                className="inline-flex h-[52px] items-center bg-paper px-8 text-[0.95rem] font-semibold text-ink-950 transition hover:bg-white"
              >
                {t.shop.chooseVersion}
              </Link>
            )}
            <Link
              href={slide.href}
              className="inline-flex h-[52px] items-center border border-ink-500 px-8 text-[0.95rem] font-semibold text-paper transition hover:border-paper"
            >
              {t.shop.toProduct}
            </Link>
          </div>
          {message && (
            <p role="status" className="mt-3 text-sm text-mist-200">
              {message}
            </p>
          )}

          {slides.length > 1 && (
            <div className="mt-11 flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t.shop.previous}
                className="inline-flex size-11 items-center justify-center rounded-full border border-ink-500 text-paper hover:border-paper"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="ltr:-scale-x-100">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t.shop.next}
                className="inline-flex size-11 items-center justify-center rounded-full border border-ink-500 text-paper hover:border-paper"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="ltr:-scale-x-100">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </button>
              <span dir="ltr" className="ms-2 text-xs text-mist-400">
                {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
              </span>
              <span aria-hidden="true" className="flex gap-1.5">
                {slides.map((item, position) => (
                  <span
                    key={item.id}
                    className={
                      position === index ? "block h-0.5 w-11 bg-paper" : "block h-0.5 w-6 bg-ink-500"
                    }
                  />
                ))}
              </span>
            </div>
          )}
        </div>

        <Link
          href={slide.href}
          tabIndex={-1}
          aria-hidden="true"
          className="relative block min-h-[22rem] bg-[radial-gradient(70%_60%_at_50%_42%,rgb(255_255_255/0.22),transparent_70%),linear-gradient(180deg,var(--color-well-top),#6f7072)] lg:min-h-[32.5rem]"
        >
          {slide.image && (
            <Image
              key={slide.id}
              src={slide.image}
              alt=""
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-contain p-[14%] animate-fade"
            />
          )}
        </Link>
      </div>
    </section>
  )
}
