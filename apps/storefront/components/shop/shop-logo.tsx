import Image from "next/image"
import { Link } from "@/components/ui/link"

/**
 * The shop's lockup (BONANZA, BARBERSHOP & SHOP), straight from
 * "logos/logo shop.png" (scripts/generate-brand-assets.mjs). Only resized,
 * never restyled.
 */
const WIDTH = 720
const HEIGHT = 287

export function ShopLogo({
  href,
  label,
  className = "h-16 w-auto",
  priority,
}: {
  /** Links the logo to this address; without it the logo is a plain image. */
  href?: string
  label?: string
  className?: string
  priority?: boolean
}) {
  const image = (
    <Image
      src="/brand/shop-lockup-720.webp"
      alt="BONANZA BARBERSHOP & SHOP"
      width={WIDTH}
      height={HEIGHT}
      priority={priority}
      unoptimized
      className={className}
    />
  )
  if (!href) {
    return image
  }
  return (
    <Link href={href} aria-label={label} className="block shrink-0">
      {image}
    </Link>
  )
}
