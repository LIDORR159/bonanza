"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { useT } from "@/components/i18n/locale-provider"

/**
 * The shop hero's picture, or a muted looping video over it when one is set.
 * The video gets a pause button (moving content must be stoppable) and does
 * not start for visitors who asked their system for reduced motion; the image
 * stays underneath as its poster.
 */
export function HeroMedia({
  image,
  alt,
  video,
}: {
  image: string
  alt: string
  video: string | null
}) {
  const t = useT()
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return
    }
    element.play().then(
      () => setPlaying(true),
      () => setPlaying(false)
    )
  }, [video])

  const toggle = () => {
    const element = ref.current
    if (!element) {
      return
    }
    if (element.paused) {
      void element.play().then(() => setPlaying(true))
    } else {
      element.pause()
      setPlaying(false)
    }
  }

  return (
    <>
      <Image
        src={image}
        alt={alt}
        fill
        priority
        sizes="(min-width: 1024px) 80vw, 100vw"
        className="object-cover object-[35%_40%]"
      />
      {video && (
        <>
          <video
            ref={ref}
            src={video}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover object-[35%_40%]"
          />
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? t.shop.pauseVideo : t.shop.playVideo}
            className="absolute bottom-7 left-7 z-10 inline-flex size-11 items-center justify-center rounded-full border border-paper/55 bg-ink-950/50 text-paper"
          >
            {playing ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7 5v14l12-7z" />
              </svg>
            )}
          </button>
        </>
      )}
    </>
  )
}
