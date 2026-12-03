"use client"

import type { StoreFaqItem } from "@bonanza/types"
import { useId, useState } from "react"

/**
 * The shop's questions, each opening its answer below it. The first one
 * starts open so the section reads as answers, not a wall of questions.
 */
export function FaqAccordion({ items }: { items: StoreFaqItem[] }) {
  const id = useId()
  const [open, setOpen] = useState<Set<string>>(() => new Set(items[0] ? [items[0].id] : []))
  const toggle = (itemId: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(itemId)) {
        next.delete(itemId)
      } else {
        next.add(itemId)
      }
      return next
    })

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => {
        const isOpen = open.has(item.id)
        const answerId = `${id}-${item.id}`
        return (
          <div
            key={item.id}
            className={
              "border bg-ink-900 transition-colors " + (isOpen ? "border-ink-500" : "border-ink-700")
            }
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-start text-[1.05rem] font-semibold sm:px-6 sm:text-lg"
              >
                {item.question}
                <span
                  aria-hidden="true"
                  className={
                    "inline-flex flex-none text-sage transition-transform duration-200 motion-reduce:transition-none " +
                    (isOpen ? "rotate-45" : "")
                  }
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </button>
            </h3>
            <div id={answerId} hidden={!isOpen} className="space-y-3 px-5 pb-5 text-base leading-relaxed text-mist-300 sm:px-6">
              {item.answer.split(/\n\s*\n/).map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
