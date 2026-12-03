import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { isLive, surfaceParam, toStoreSection } from "../../../../lib/content"
import { listLocalized } from "../../../../lib/localized"
import { HOMEPAGE_SURFACES } from "../../../../modules/cms/constants"
import { isPreviewRequest } from "../_shared"

/**
 * A home page: visible, published sections in display order. `?surface=shop`
 * returns the shop's; without it, the barbershop site's.
 */
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const surface = surfaceParam(req.query.surface)
  if (!surface) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `surface must be one of: ${HOMEPAGE_SURFACES.join(", ")}.`
    )
  }
  const preview = isPreviewRequest(req)
  const sections = await listLocalized(req, "homepage_section", {
    filters: preview ? { surface } : { surface, is_visible: true, status: "published" },
    order: { rank: "ASC" },
  })
  res.json({
    sections: sections
      .filter((section) => preview || isLive(section))
      .map(toStoreSection),
  })
}
