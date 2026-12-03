import type { CSSProperties } from "react"
import { getT } from "@/lib/i18n/server"

/**
 * The panel beside the sign-in and sign-up forms: a brushed-metal comb
 * engraved BONANZA, floating slowly, with a light running along its spine and
 * a few hair clippings drifting past. On phones it is a short strip above the
 * form, without the caption.
 *
 * All the movement is CSS (globals.css: comb-float, comb-shadow, comb-glint,
 * comb-clipping), so it stops for visitors who ask their system for reduced
 * motion and with "stop motion" in the accessibility menu.
 */

/** left %, top %, sideways drift px, starting turn deg, duration s, delay s */
const CLIPPINGS: [number, number, number, number, number, number][] = [
  [18, 30, -40, 20, 6.5, -1],
  [30, 62, 30, -30, 8, -4],
  [44, 22, -20, 70, 7, -2.5],
  [58, 70, 25, 10, 9, -6],
  [66, 36, -35, -50, 7.5, -3.2],
  [26, 48, 10, 110, 8.5, -5.4],
  [52, 54, -15, 40, 6.8, -0.8],
  [72, 58, 20, -80, 9.5, -7],
]

/** The teeth: fine on one half, wide on the other, as on a barber's comb. */
const TEETH = [
  ...Array.from({ length: 29 }, (_, index) => ({ x: 24 + index * 8.4, width: 4.2, height: 86 })),
  ...Array.from({ length: 17 }, (_, index) => ({ x: 274 + index * 13.5, width: 7, height: 90 })),
]

function Comb({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 524 136" aria-hidden="true" className={className} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="comb-spine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f5f6" />
          <stop offset="0.42" stopColor="#c3c5c8" />
          <stop offset="0.58" stopColor="#8e9094" />
          <stop offset="1" stopColor="#d9dadc" />
        </linearGradient>
        <linearGradient id="comb-teeth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9bbbe" />
          <stop offset="0.6" stopColor="#8a8c90" />
          <stop offset="1" stopColor="#5f6165" />
        </linearGradient>
        <linearGradient id="comb-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="comb-spine-clip">
          <rect x="6" y="6" width="512" height="40" rx="12" />
        </clipPath>
      </defs>
      <g fill="url(#comb-teeth)">
        {TEETH.map((tooth) => (
          <rect
            key={tooth.x}
            x={tooth.x}
            y="40"
            width={tooth.width}
            height={tooth.height}
            rx={tooth.width / 2}
          />
        ))}
      </g>
      <rect x="6" y="6" width="512" height="40" rx="12" fill="url(#comb-spine)" />
      <rect x="18" y="10" width="488" height="2.5" rx="1.25" fill="#ffffff" opacity="0.7" />
      <text
        x="262"
        y="32"
        textAnchor="middle"
        direction="ltr"
        fontFamily="Heebo, Arial, sans-serif"
        fontSize="14"
        fontWeight="800"
        letterSpacing="7"
        fill="#0b0c0d"
        fillOpacity="0.5"
      >
        BONANZA
      </text>
      <g clipPath="url(#comb-spine-clip)">
        <rect className="comb-glint" x="0" y="0" width="130" height="52" fill="url(#comb-sheen)" />
      </g>
    </svg>
  )
}

export function FloatingComb({ className = "" }: { className?: string }) {
  const t = getT()
  return (
    <div
      className={`relative h-52 overflow-hidden border-y border-ink-700 bg-ink-900 bg-[radial-gradient(58%_52%_at_50%_42%,rgb(169_171_157/0.2),transparent_72%)] sm:h-64 lg:h-auto lg:min-h-[40rem] lg:border ${className}`}
    >
      {CLIPPINGS.map(([left, top, drift, turn, duration, delay]) => (
        <span
          key={`${left}-${top}`}
          aria-hidden="true"
          className="comb-clipping absolute h-[11px] w-0.5 rounded-[1px] bg-mist-400"
          style={
            {
              left: `${left}%`,
              top: `${top}%`,
              "--drift": `${drift}px`,
              "--turn": `${turn}deg`,
              "--duration": `${duration}s`,
              "--delay": `${delay}s`,
            } as CSSProperties
          }
        />
      ))}

      <div className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 lg:top-[40%]">
        <div className="animate-comb-float">
          <Comb className="block w-[15rem] sm:w-[19rem] lg:w-[29rem]" />
        </div>
        <div
          aria-hidden="true"
          className="mx-auto mt-8 h-3.5 w-[70%] animate-comb-shadow rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.75),transparent)] lg:mt-[4.4rem] lg:h-[22px]"
        />
      </div>

      <div className="absolute inset-x-11 bottom-10 hidden lg:block">
        <p className="mb-2.5 text-xs font-semibold tracking-[0.24em] text-sage">
          <bdi dir="ltr">{t.shop.name}</bdi>
        </p>
        <p className="whitespace-pre-line font-serif text-[2.5rem] font-medium leading-[1.12]">
          {t.account.visualTitle}
        </p>
        <p className="mt-2.5 text-base text-mist-300">{t.account.visualText}</p>
      </div>
    </div>
  )
}
