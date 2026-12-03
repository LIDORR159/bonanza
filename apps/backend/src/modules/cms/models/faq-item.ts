import { model } from "@medusajs/framework/utils"
import { PUBLISH_STATUSES } from "../constants"

/**
 * One question and answer of the shop's FAQ. The answer is plain text; a blank
 * line starts a new paragraph.
 */
const FaqItem = model
  .define("faq_item", {
    id: model.id({ prefix: "faq" }).primaryKey(),
    question: model.text().translatable(),
    answer: model.text().translatable(),
    rank: model.number().default(0),
    status: model.enum([...PUBLISH_STATUSES]).default("draft"),
    updated_by: model.text().nullable(),
  })
  .indexes([{ on: ["rank"] }])

export default FaqItem
