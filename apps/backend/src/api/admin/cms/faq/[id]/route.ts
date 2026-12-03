import { deleteRecord, retrieveRecord, updateRecord } from "../../_crud"

export const GET = retrieveRecord("faq_item")
export const POST = updateRecord("faq_item")
export const DELETE = deleteRecord("faq_item")
