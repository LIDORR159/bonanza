import { createRecord, listRecords } from "../_crud"

// `?surface=site` or `?surface=shop` lists one home page's sections.
export const GET = listRecords("homepage_section", { filterable: ["surface"] })
export const POST = createRecord("homepage_section")
