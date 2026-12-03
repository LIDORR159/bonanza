"use client"

import { useEffect, useState, useTransition } from "react"
import { useCart } from "@/components/cart/cart-context"
import { useT } from "@/components/i18n/locale-provider"
import { CheckIcon } from "@/components/ui/icons"
import { Link } from "@/components/ui/link"
import { addToCart } from "@/lib/medusa/cart"

/**
 * One tap to the cart for a product with a single version; a product with
 * several (sizes, finishes) links to its page to choose one instead.
 */
export function AddToCartButton({
  variantId,
  href,
  productTitle,
  className,
}: {
  variantId: string | null
  href: string
  productTitle: string
  className: string
}) {
  const t = useT()
  const { setCount } = useCart()
  const [pending, startTransition] = useTransition()
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null)

  // The confirmation fades back to the button's label after a moment.
  useEffect(() => {
    if (!state?.ok) {
      return
    }
    const timer = setTimeout(() => setState(null), 2500)
    return () => clearTimeout(timer)
  }, [state])

  if (!variantId) {
    return (
      <Link href={href} className={className}>
        {t.shop.chooseVersion}
        <span className="sr-only">: {productTitle}</span>
      </Link>
    )
  }

  const add = () =>
    startTransition(async () => {
      const result = await addToCart({ variantId, quantity: 1 })
      if (result.ok) {
        setCount(result.count)
        setState({ ok: true, text: t.product.added })
      } else {
        setState({ ok: false, text: result.error })
      }
    })

  return (
    <>
      <button type="button" onClick={add} disabled={pending} className={className}>
        {state?.ok ? (
          <>
            <CheckIcon className="size-4" />
            {t.product.added}
          </>
        ) : pending ? (
          t.product.adding
        ) : (
          t.product.addToCart
        )}
        <span className="sr-only">: {productTitle}</span>
      </button>
      <span role="status" className={state && !state.ok ? "mt-2 block text-sm text-mist-200" : "sr-only"}>
        {state?.text}
      </span>
    </>
  )
}
