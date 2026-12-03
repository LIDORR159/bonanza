"use client"

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { ArrowIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"

/**
 * A few product lists under one heading row, switched by tabs. The lists are
 * rendered on the server; this only shows one at a time. Arrow keys move
 * between the tabs, following the reading direction.
 */
export function ProductTabs({
  tabs,
  link,
}: {
  tabs: { label: string; panel: ReactNode }[]
  link: { label: string; href: string } | null
}) {
  const id = useId()
  const [active, setActive] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const step =
      event.key === "ArrowLeft" ? (rtl ? 1 : -1) : event.key === "ArrowRight" ? (rtl ? -1 : 1) : 0
    const target =
      event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : step ? (active + step + tabs.length) % tabs.length : null
    if (target == null) {
      return
    }
    event.preventDefault()
    setActive(target)
    buttons.current[target]?.focus()
  }

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-ink-700">
        <div role="tablist" onKeyDown={onKeyDown} className="flex gap-6 sm:gap-7">
          {tabs.map((tab, index) => (
            <button
              key={tab.label}
              ref={(element) => {
                buttons.current[index] = element
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-selected={index === active}
              aria-controls={`${id}-panel-${index}`}
              tabIndex={index === active ? 0 : -1}
              onClick={() => setActive(index)}
              className={
                "-mb-px border-b-2 pb-3.5 font-serif text-2xl font-medium transition sm:text-[1.9rem] " +
                (index === active
                  ? "border-paper text-paper"
                  : "border-transparent text-mist-400 hover:text-mist-200")
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
        {link && (
          <Link
            href={link.href}
            className="inline-flex items-center gap-1.5 pb-4 text-sm text-mist-300 hover:text-paper"
          >
            {link.label}
            <ArrowIcon className="size-4" />
          </Link>
        )}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.label}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== active}
        >
          {tab.panel}
        </div>
      ))}
    </>
  )
}
