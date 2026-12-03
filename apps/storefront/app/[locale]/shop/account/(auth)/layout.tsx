import { redirect } from "next/navigation"
import type { ReactNode } from "react"
import { FloatingComb } from "@/components/account/floating-comb"
import { retrieveCustomer } from "@/lib/medusa/customer-data"
import { href, withLocale } from "@/lib/i18n/server"

export const dynamic = "force-dynamic"

/**
 * Sign-in pages: the form on the reading side and the floating comb beside
 * it; on phones the comb is a strip above the form. A customer who is already
 * signed in goes to their account.
 */
export default withLocale(async function AuthLayout({
  children,
}: {
  children: ReactNode
}) {
  if (await retrieveCustomer()) {
    redirect(href("/account"))
  }
  return (
    <div className="container-shop grid gap-9 pb-16 lg:grid-cols-[minmax(0,28.75rem)_minmax(0,1fr)] lg:items-stretch lg:gap-20 lg:py-12">
      {/* Square corners, as everywhere else in the shop. */}
      <div className="order-2 [&_button]:rounded-none [&_input]:rounded-none lg:order-1 lg:pt-4">
        {children}
      </div>
      <FloatingComb className="order-1 -mx-5 md:-mx-10 lg:order-2 lg:mx-0" />
    </div>
  )
})
