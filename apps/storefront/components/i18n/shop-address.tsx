"use client"

import { createContext, useContext, type ReactNode } from "react"

const ShopAddressContext = createContext<string | null>(null)

/**
 * Tells the links on the barbershop site where the shop is served, when it
 * has its own address. Store links then point there directly, skipping the
 * redirect proxy.ts would otherwise send. The address is read on the server
 * at run time, so one build serves any domain.
 */
export function ShopAddress({ url, children }: { url: string | null; children: ReactNode }) {
  return <ShopAddressContext.Provider value={url}>{children}</ShopAddressContext.Provider>
}

/** The shop's own address, or null when links stay on the current one. */
export const useShopAddress = (): string | null => useContext(ShopAddressContext)
