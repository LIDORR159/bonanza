import { createRecord, listRecords } from "../_crud"

export const GET = listRecords("faq_item", { filterable: ["status"] })
export const POST = createRecord("faq_item")
