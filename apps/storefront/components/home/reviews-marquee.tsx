"use client"

import { useState, type ReactNode } from "react"
import { useT } from "@/components/i18n/locale-provider"

/** Seconds each card takes to cross; the whole row is slow on purpose. */
const SECONDS_PER_CARD = 7

/**
 * Reviews in two full-width rows that drift slowly in opposite directions,
 * fading out at both edges. Each row holds its cards twice, so the loop has no
 * seam; the second copy is hidden from screen readers.
 *
 * Moving content needs a way to stop it: the rows pause under the pointer, a
 * button stops them for good, and they never move for visitors who asked for
 * reduced motion or switched animations off in the accessibility menu. Stopped
 * rows can be scrolled sideways instead.
 */
export function ReviewsMarquee({ rows }: { rows: ReactNode[][] }) {
  const t = useT()
  const [paused, setPaused] = useState(false)

  return (
    <div className={paused ? "marquee-paused" : undefined}>
      {/* Above the rows, where the floating buttons never cover it. */}
      <div className="container-site mb-5 flex justify-end">
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          aria-pressed={paused}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-600 px-4 text-sm text-mist-200 transition hover:border-mist-400 hover:text-paper"
        >
          {paused ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 5v14l12-7z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          )}
          {paused ? t.reviews.play : t.reviews.pause}
        </button>
      </div>
      <div className="space-y-5">
        {rows.map((cards, index) => (
          <div
            key={index}
            dir="ltr"
            className="marquee overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
          >
            <ul
              aria-label={t.reviews.rowLabel(index + 1)}
              className={`marquee-track flex w-max gap-5 ${index % 2 ? "marquee-reverse" : ""}`}
              style={{ animationDuration: `${Math.max(cards.length, 4) * SECONDS_PER_CARD}s` }}
            >
              {cards.map((card, position) => (
                <li key={position} className="w-[20rem] shrink-0 sm:w-[23rem]">
                  {card}
                </li>
              ))}
              {/* The same cards again, so the row loops without a gap. */}
              {cards.map((card, position) => (
                <li
                  key={`copy-${position}`}
                  aria-hidden="true"
                  inert
                  className="marquee-copy w-[20rem] shrink-0 sm:w-[23rem]"
                >
                  {card}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
