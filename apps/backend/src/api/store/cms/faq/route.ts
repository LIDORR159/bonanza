import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { toStoreFaqItem } from "../../../../lib/content"
import { listLocalized } from "../../../../lib/localized"
import { isPreviewRequest } from "../_shared"

/** The shop's published questions and answers, in display order. */
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const items = await listLocalized(req, "faq_item", {
    filters: isPreviewRequest(req) ? {} : { status: "published" },
    order: { rank: "ASC" },
  })
  res.json({ faq_items: items.map(toStoreFaqItem) })
}
