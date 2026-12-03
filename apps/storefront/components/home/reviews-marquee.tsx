"use client"

import type { ReactNode } from "react"
import { useT } from "@/components/i18n/locale-provider"

/** Seconds each card takes to cross; the whole row is slow on purpose. */
const SECONDS_PER_CARD = 7

/**
 * Reviews in two full-width rows that drift slowly in opposite directions,
 * fading out at both edges. Each row holds its cards twice, so the loop has no
 * seam; the second copy is hidden from screen readers.
 *
 * The rows pause under the pointer and while a card has keyboard focus, and
 * they never move for visitors who asked for reduced motion or switched
 * animations off in the accessibility menu. Stopped rows scroll sideways.
 */
export function ReviewsMarquee({ rows }: { rows: ReactNode[][] }) {
  const t = useT()

  return (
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
  )
}
