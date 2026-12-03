"use client"

import Image from "next/image"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { useLocale, useT } from "@/components/i18n/locale-provider"
import { ArrowIcon, CloseIcon, SearchIcon } from "@/components/ui/icons"
import { Link, useStoreNavigate, useStorePath } from "@/components/ui/link"
import {
  MAX_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
  type LiveSearchResult,
} from "@/lib/search-types"

/** How long typing has to pause before a search is sent. */
const DEBOUNCE_MS = 220

/**
 * A search box that shows results while typing, from the third letter:
 * products with their picture and price, then matching categories, brands and
 * pages. Enter (or the link at the bottom) opens the full results page.
 *
 * Arrow keys move from the box into the results and between them; Escape
 * closes them. A status line tells screen readers how many products matched.
 */
export function LiveSearch({
  id,
  label,
  placeholder,
  layout,
  formClassName,
  inputClassName,
  autoFocus,
  onNavigate,
}: {
  id: string
  label: string
  placeholder: string
  /** "dropdown" floats the results under the box; "inline" lets them flow below it (menus). */
  layout: "dropdown" | "inline"
  formClassName: string
  inputClassName: string
  autoFocus?: boolean
  /** Runs before leaving for a result, for example to close a menu. */
  onNavigate?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const navigate = useStoreNavigate()
  const toHref = useStorePath()
  const panelId = useId()
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<LiveSearchResult | null>(null)
  const [open, setOpen] = useState(false)
  // Escape hands focus back to the box without opening the results again.
  const keepClosed = useRef(false)

  const q = query.trim().slice(0, MAX_SEARCH_LENGTH)
  const longEnough = [...q].length >= MIN_SEARCH_LENGTH
  // Only the answer to what is typed now; an older answer is never shown.
  const current = longEnough && result?.q === q ? result : null

  useEffect(() => {
    if (!longEnough) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?${new URLSearchParams({ q, locale })}`, {
          signal: controller.signal,
        })
        if (response.ok) {
          setResult((await response.json()) as LiveSearchResult)
        }
      } catch {
        // Aborted by newer typing, or offline: Enter still opens the results page.
      }
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [q, longEnough, locale])

  // A click anywhere else closes the results.
  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const leave = () => {
    setOpen(false)
    onNavigate?.()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      keepClosed.current = true
      input.current?.focus()
      keepClosed.current = false
      return
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return
    }
    const links = Array.from(
      box.current?.querySelectorAll<HTMLAnchorElement>("a[data-result]") ?? []
    )
    if (!links.length) {
      return
    }
    event.preventDefault()
    const index = links.indexOf(document.activeElement as HTMLAnchorElement)
    const next =
      event.key === "ArrowDown" ? (index + 1) % links.length : index <= 0 ? -1 : index - 1
    if (next === -1) {
      input.current?.focus()
    } else {
      links[next]!.focus()
    }
  }

  const showPanel = open && q.length > 0
  const nothing =
    current &&
    !current.products.length &&
    !current.categories.length &&
    !current.brands.length &&
    !current.pages.length
  const resultsPath = `/products?q=${encodeURIComponent(q)}`

  return (
    <div ref={box} className="relative w-full" onKeyDown={onKeyDown}>
      <form
        role="search"
        action={toHref("/products")}
        className={formClassName}
        onSubmit={(event) => {
          event.preventDefault()
          leave()
          navigate(q ? resultsPath : "/products")
        }}
      >
        <SearchIcon className="size-5 shrink-0 text-mist-400" />
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <input
          ref={input}
          id={id}
          type="search"
          name="q"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => {
            if (!keepClosed.current) {
              setOpen(true)
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          aria-controls={showPanel ? panelId : undefined}
          className={inputClassName}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("")
              input.current?.focus()
            }}
            aria-label={t.liveSearch.clear}
            className="inline-flex size-8 shrink-0 items-center justify-center text-mist-400 hover:text-paper"
          >
            <CloseIcon className="size-4" />
          </button>
        )}
      </form>

      <p role="status" className="sr-only">
        {current ? (current.count ? t.liveSearch.found(current.count) : t.liveSearch.noResults(q)) : ""}
      </p>

      {showPanel && (
        <div
          id={panelId}
          role="region"
          aria-label={t.liveSearch.results}
          className={
            layout === "dropdown"
              ? "absolute start-0 top-full z-50 mt-2 w-[min(46rem,calc(100vw-2.5rem))] border border-ink-600 bg-ink-900 text-paper shadow-[0_30px_70px_-20px_rgb(0_0_0/0.9)] animate-pop"
              : "mt-2 border border-ink-700 bg-ink-900 text-paper"
          }
        >
          {!longEnough ? (
            <Note>{t.liveSearch.keepTyping}</Note>
          ) : !current ? (
            <Note>{t.liveSearch.searching}</Note>
          ) : nothing ? (
            <Note>{t.liveSearch.noResults(q)}</Note>
          ) : (
            <>
              <div
                className={
                  layout === "dropdown" && (current.categories.length || current.brands.length || current.pages.length)
                    ? "grid md:grid-cols-[minmax(0,1fr)_13rem]"
                    : ""
                }
              >
                {current.products.length > 0 && (
                  <Group title={t.liveSearch.products}>
                    <ul>
                      {current.products.map((product) => (
                        <li key={product.id}>
                          <Link
                            data-result
                            href={product.href}
                            onClick={leave}
                            className="flex items-center gap-3.5 px-4 py-2.5 outline-none transition hover:bg-ink-800 focus-visible:bg-ink-800 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-paper"
                          >
                            <span className="product-well relative block size-14 flex-none">
                              {product.image && (
                                <Image
                                  src={product.image}
                                  alt=""
                                  fill
                                  sizes="56px"
                                  className="object-contain p-1.5"
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              {product.brand && (
                                <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-mist-400">
                                  <bdi>{product.brand}</bdi>
                                </span>
                              )}
                              <span className="line-clamp-2 block text-sm font-medium leading-snug">
                                {product.title}
                              </span>
                            </span>
                            {product.price && (
                              <span className="flex-none text-end text-sm">
                                <bdi dir="ltr" className="block font-bold">
                                  {product.price}
                                </bdi>
                                {product.originalPrice && (
                                  <bdi dir="ltr" className="block text-xs text-mist-400 line-through">
                                    {product.originalPrice}
                                  </bdi>
                                )}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Group>
                )}
                {(current.categories.length > 0 || current.brands.length > 0 || current.pages.length > 0) && (
                  <div
                    className={
                      layout === "dropdown" && current.products.length
                        ? "border-t border-ink-700 md:border-s md:border-t-0"
                        : current.products.length
                          ? "border-t border-ink-700"
                          : ""
                    }
                  >
                    {current.categories.length > 0 && (
                      <Group title={t.liveSearch.categories}>
                        <SimpleLinks
                          items={current.categories.map((c) => ({ key: c.id, label: c.name, href: c.href }))}
                          onClick={leave}
                        />
                      </Group>
                    )}
                    {current.brands.length > 0 && (
                      <Group title={t.liveSearch.brands}>
                        <SimpleLinks
                          items={current.brands.map((b) => ({ key: b.href, label: b.name, href: b.href }))}
                          onClick={leave}
                        />
                      </Group>
                    )}
                    {current.pages.length > 0 && (
                      <Group title={t.liveSearch.pages}>
                        <SimpleLinks
                          items={current.pages.map((p) => ({ key: p.href, label: p.title, href: p.href }))}
                          onClick={leave}
                        />
                      </Group>
                    )}
                  </div>
                )}
              </div>
              {current.count > 0 && (
                <Link
                  data-result
                  href={resultsPath}
                  onClick={leave}
                  className="flex items-center justify-between gap-3 border-t border-ink-700 px-4 py-3 text-sm font-semibold outline-none transition hover:bg-ink-800 focus-visible:bg-ink-800 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-paper"
                >
                  {t.liveSearch.viewAll(current.count)}
                  <ArrowIcon className="size-4" />
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

const Note = ({ children }: { children: ReactNode }) => (
  <p className="px-4 py-3.5 text-sm text-mist-400">{children}</p>
)

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="py-2">
    <h3 className="px-4 pb-1 pt-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-sage">
      {title}
    </h3>
    {children}
  </section>
)

function SimpleLinks({
  items,
  onClick,
}: {
  items: { key: string; label: string; href: string }[]
  onClick: () => void
}) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.key}>
          <Link
            data-result
            href={item.href}
            onClick={onClick}
            className="block px-4 py-1.5 text-sm text-mist-200 outline-none transition hover:bg-ink-800 hover:text-paper focus-visible:bg-ink-800 focus-visible:text-paper focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-paper"
          >
            <bdi>{item.label}</bdi>
          </Link>
        </li>
      ))}
    </ul>
  )
}
