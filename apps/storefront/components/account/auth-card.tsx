import type { ReactNode } from "react"
import { getT } from "@/lib/i18n/server"

/** The heading and form of a sign-in page; the layout puts the comb beside it. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  const t = getT()
  return (
    <div className="w-full">
      <p className="mb-3.5 text-xs font-semibold tracking-[0.2em] text-sage">{t.account.title}</p>
      <h1 className="mb-8 font-serif text-4xl font-medium leading-[1.1] sm:text-5xl">{title}</h1>
      {children}
    </div>
  )
}
