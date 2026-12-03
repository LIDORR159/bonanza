import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

/**
 * Which ways of signing in the shop offers, so the storefront shows the
 * "Continue with Google" button only when a Google client is configured
 * (see the sign-in providers in medusa-config.ts).
 */
export const GET = async (_req: MedusaRequest, res: MedusaResponse) => {
  res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  })
}
