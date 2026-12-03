import { defineRouteConfig } from "@medusajs/admin-sdk"
import { DocumentText } from "@medusajs/icons"
import { StatusBadge, Switch, Table, Tabs, Text } from "@medusajs/ui"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useSearchParams } from "react-router-dom"
import { ContentTabs } from "../../components/content-tabs"
import { EmptyRow, ListShell, moved, RowActions } from "../../components/list-shell"
import { RecordDrawer, type FieldSpec } from "../../components/record-form"
import { clean, useList, useRemove, useReorder, useSave, type Row } from "../../lib/api"
import {
  BANNER_PLACEMENTS,
  MAX_PRODUCT_TABS,
  pick,
  PRODUCT_SOURCES,
  publishState,
  SECTION_TYPES,
  STATE_COLOR,
  SURFACES,
  type Surface,
} from "../../lib/options"

const PATH = "/admin/cms/sections"
const SAVED_FIELDS = [
  "type", "key", "title", "subtitle", "body", "image_url", "mobile_image_url", "image_alt",
  "cta_label", "cta_url", "secondary_cta_label", "secondary_cta_url", "is_visible", "status",
  "publish_at",
] as const

const has = (types: string[]) => (values: Record<string, any>) => types.includes(values.type)
const SOURCES_WITH_ID = ["tag", "category", "collection", "brand"]
/** The types that take their products from one product source. */
const WITH_PRODUCT_SOURCE = ["product_rail", "shop_hero", "product_slider"]
/** The form's tab rows: 1, 2, 3. */
const TAB_ROWS = Array.from({ length: MAX_PRODUCT_TABS }, (_, index) => index + 1)

type ProductSource = { type: string; id?: string }

/** A product source as the two form fields that choose it. */
const sourceFields = (prefix: string, source: ProductSource | undefined) => ({
  [`${prefix}source_type`]: source?.type ?? "newest",
  [`${prefix}source_id`]: source?.id ?? "",
})

/** The two form fields back into a product source. */
const toSource = (values: Record<string, any>, prefix = ""): ProductSource => {
  const type = values[`${prefix}source_type`] || "newest"
  return SOURCES_WITH_ID.includes(type) ? { type, id: values[`${prefix}source_id`] } : { type }
}

/** The stored `settings` object, flattened into form fields. */
const toForm = (section: Row | Record<string, any>) => {
  const settings = section.settings ?? {}
  const tabs: { label: string; product_source: ProductSource }[] = settings.tabs ?? []
  return {
    status: "draft",
    is_visible: true,
    type: "product_rail",
    ...section,
    ...sourceFields("", settings.product_source),
    limit: settings.limit ?? null,
    banner_placement: settings.banner_placement ?? "home_primary",
    video_url: settings.video_url ?? "",
    ...Object.fromEntries(
      TAB_ROWS.flatMap((row) => [
        [`tab${row}_label`, tabs[row - 1]?.label ?? ""],
        ...Object.entries(sourceFields(`tab${row}_`, tabs[row - 1]?.product_source)),
      ])
    ),
  }
}

/** Form fields back into the `settings` shape the section's type uses. */
const toSettings = (values: Record<string, any>) => {
  const limit = values.limit ? { limit: Number(values.limit) } : {}
  switch (values.type) {
    case "product_rail":
    case "product_slider":
      return { ...limit, product_source: toSource(values) }
    case "shop_hero": {
      const video = typeof values.video_url === "string" ? values.video_url.trim() : ""
      return { ...limit, product_source: toSource(values), ...(video ? { video_url: video } : {}) }
    }
    case "product_tabs":
      return {
        ...limit,
        // A row without a label is an unused tab.
        tabs: TAB_ROWS.filter((row) => String(values[`tab${row}_label`] ?? "").trim()).map(
          (row) => ({
            label: String(values[`tab${row}_label`]).trim(),
            product_source: toSource(values, `tab${row}_`),
          })
        ),
      }
    case "banner_slot":
      return { banner_placement: values.banner_placement }
    case "categories":
    case "brands":
    case "gallery":
    case "reviews":
      return limit
    default:
      return {}
  }
}

const HomepageSectionsPage = () => {
  const { t } = useTranslation()
  // Which home page is shown. Kept in the address so a reload stays on it.
  const [params, setParams] = useSearchParams()
  const surface: Surface = params.get("surface") === "shop" ? "shop" : "site"
  const { data, isLoading } = useList(PATH, "sections", { surface, limit: 200 })
  const save = useSave(PATH, t("bonanza.common.saved"))
  const remove = useRemove(PATH, t("bonanza.common.deleted"))
  const reorder = useReorder(PATH, "/admin/cms/section-order")
  const [editing, setEditing] = useState<Record<string, any> | null>(null)

  // What a product row can take its products from.
  const collections = useList("/admin/collections", "collections", { limit: 200, fields: "id,title" })
  const categories = useList("/admin/product-categories", "product_categories", { limit: 200, fields: "id,name" })
  const tags = useList("/admin/product-tags", "product_tags", { limit: 200, fields: "id,value" })
  const brands = useList("/admin/brands", "brands", { limit: 200 })

  const sourceOptions = (type: string) => {
    const rows =
      type === "collection" ? collections.data?.rows
      : type === "category" ? categories.data?.rows
      : type === "tag" ? tags.data?.rows
      : brands.data?.rows
    return (rows ?? []).map((row) => ({
      value: row.id,
      label: String(row.title ?? row.name ?? row.value ?? row.id),
    }))
  }
  const sourceTypeOptions = PRODUCT_SOURCES.map((source) => ({
    value: source,
    label: t(`bonanza.sections.sources.${source}`),
  }))

  const rows = data?.rows ?? []
  const ids = rows.map((row) => row.id)
  const linkHint = t("bonanza.fields.linkHint")
  // The info strip has no text of its own: it shows the hours, address and
  // phone from the site settings.
  const withTitle = has([
    "hero", "product_rail", "categories", "brands", "academy", "editorial", "newsletter",
    "about", "pricing", "gallery", "reviews", "shop_hero", "product_slider", "product_tabs",
    "faq", "promises",
  ])
  const withSubtitle = has([
    "hero", "product_rail", "academy", "editorial", "newsletter", "about", "pricing", "gallery",
    "reviews", "shop_hero", "faq",
  ])
  const withBody = has(["academy", "editorial", "about", "pricing", "shop_hero", "faq"])
  const withImage = has(["hero", "academy", "about", "shop_hero", "editorial"])
  const withButton = has([
    "hero", "product_rail", "categories", "brands", "academy", "about", "pricing", "gallery",
    "shop_hero", "editorial",
  ])
  const withSecondButton = has(["hero", "academy", "shop_hero", "editorial"])

  const fields: FieldSpec[] = [
    {
      name: "type", label: t("bonanza.fields.type"), type: "select", required: true,
      hint: t("bonanza.sections.typeHint"),
      options: SECTION_TYPES.map((type) => ({ value: type, label: t(`bonanza.sections.types.${type}`) })),
    },
    { name: "key", label: t("bonanza.fields.key"), hint: t("bonanza.fields.keyHint"), required: true, ltr: true },
    { name: "title", label: t("bonanza.fields.title"), when: withTitle },
    { name: "subtitle", label: t("bonanza.fields.subtitle"), when: withSubtitle },
    { name: "body", label: t("bonanza.fields.body"), type: "textarea", when: withBody },
    {
      name: "body", label: t("bonanza.sections.promises"), hint: t("bonanza.sections.promisesHint"),
      type: "textarea", when: has(["promises"]),
    },
    { name: "image_url", label: t("bonanza.fields.image"), type: "image", when: withImage },
    { name: "image_alt", label: t("bonanza.fields.imageAlt"), hint: t("bonanza.fields.imageAltHint"), when: withImage },
    {
      name: "video_url", label: t("bonanza.sections.videoUrl"), hint: t("bonanza.sections.videoUrlHint"),
      type: "url", when: has(["shop_hero"]),
    },
    { name: "cta_label", label: t("bonanza.fields.ctaLabel"), when: withButton },
    { name: "cta_url", label: t("bonanza.fields.ctaUrl"), type: "url", hint: linkHint, when: withButton },
    // The FAQ's button always opens WhatsApp, so only its text is asked for.
    {
      name: "cta_label", label: t("bonanza.fields.ctaLabel"), hint: t("bonanza.sections.faqButtonHint"),
      when: has(["faq"]),
    },
    { name: "secondary_cta_label", label: t("bonanza.fields.secondaryCtaLabel"), when: withSecondButton },
    { name: "secondary_cta_url", label: t("bonanza.fields.secondaryCtaUrl"), type: "url", hint: linkHint, when: withSecondButton },
    {
      name: "source_type", label: t("bonanza.fields.productSource"), type: "select",
      when: has(WITH_PRODUCT_SOURCE), options: sourceTypeOptions,
    },
    {
      name: "source_id", label: t("bonanza.fields.linkRef"), type: "select",
      options: (values) => sourceOptions(values.source_type),
      when: (current) =>
        WITH_PRODUCT_SOURCE.includes(current.type) && SOURCES_WITH_ID.includes(current.source_type),
    },
    ...TAB_ROWS.flatMap((row): FieldSpec[] => [
      {
        name: `tab${row}_label`, label: t("bonanza.sections.tabLabel", { number: row }),
        hint: row === 1 ? t("bonanza.sections.tabLabelHint") : undefined,
        when: has(["product_tabs"]),
      },
      {
        name: `tab${row}_source_type`, label: t("bonanza.sections.tabSource", { number: row }),
        type: "select", when: has(["product_tabs"]), options: sourceTypeOptions,
      },
      {
        name: `tab${row}_source_id`, label: t("bonanza.sections.tabTarget", { number: row }),
        type: "select",
        options: (values) => sourceOptions(values[`tab${row}_source_type`]),
        when: (current) =>
          current.type === "product_tabs" &&
          SOURCES_WITH_ID.includes(current[`tab${row}_source_type`]),
      },
    ]),
    {
      name: "limit", label: t("bonanza.fields.limit"), type: "number",
      when: has([
        "product_rail", "categories", "brands", "gallery", "reviews", "shop_hero",
        "product_slider", "product_tabs",
      ]),
    },
    {
      name: "banner_placement", label: t("bonanza.fields.bannerPlacement"), type: "select", when: has(["banner_slot"]),
      options: BANNER_PLACEMENTS.map((placement) => ({ value: placement, label: t(`bonanza.banners.placements.${placement}`) })),
    },
    { name: "is_visible", label: t("bonanza.fields.isVisible"), type: "switch" },
    {
      name: "status", label: t("bonanza.common.status"), type: "select",
      options: [
        { value: "draft", label: t("bonanza.common.draft") },
        { value: "published", label: t("bonanza.common.published") },
      ],
    },
    { name: "publish_at", label: t("bonanza.fields.publishAt"), type: "datetime", hint: t("bonanza.fields.publishAtHint"), when: (current) => current.status === "published" },
  ]

  return (
    <div className="flex flex-col gap-3">
      <ContentTabs />
      <ListShell
        heading={t("bonanza.sections.heading")}
        description={t("bonanza.sections.description")}
        addLabel={t("bonanza.sections.add")}
        onAdd={() =>
          setEditing(toForm({ type: surface === "shop" ? "product_slider" : "product_rail" }))
        }
      >
        <div className="flex flex-col gap-2 px-6 py-3">
          <Tabs
            value={surface}
            onValueChange={(next) => setParams(next === "shop" ? { surface: "shop" } : {})}
          >
            <Tabs.List>
              {SURFACES.map((option) => (
                <Tabs.Trigger key={option} value={option}>
                  {t(`bonanza.sections.surfaces.${option}`)}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs>
          <Text size="small" className="text-ui-fg-subtle">
            {t(`bonanza.sections.surfaceHints.${surface}`)}
          </Text>
        </div>
        {rows.length ? (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>{t("bonanza.fields.title")}</Table.HeaderCell>
                <Table.HeaderCell>{t("bonanza.fields.type")}</Table.HeaderCell>
                <Table.HeaderCell>{t("bonanza.common.status")}</Table.HeaderCell>
                <Table.HeaderCell>{t("bonanza.common.visible")}</Table.HeaderCell>
                <Table.HeaderCell />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map((section, index) => {
                const state = publishState(section)
                return (
                  <Table.Row key={section.id}>
                    <Table.Cell>
                      <span className="txt-compact-small-plus">{section.title || section.key}</span>
                      <span className="text-ui-fg-muted ms-2" dir="ltr">{section.key}</span>
                    </Table.Cell>
                    <Table.Cell>{t(`bonanza.sections.types.${section.type}`)}</Table.Cell>
                    <Table.Cell>
                      <StatusBadge color={STATE_COLOR[state]}>{t(`bonanza.common.${state}`)}</StatusBadge>
                    </Table.Cell>
                    <Table.Cell>
                      <Switch
                        size="small"
                        aria-label={t("bonanza.fields.isVisible")}
                        checked={section.is_visible}
                        onCheckedChange={(checked) =>
                          save.mutate({ id: section.id, data: { is_visible: checked } })
                        }
                      />
                    </Table.Cell>
                    <Table.Cell>
                      <RowActions
                        onMoveUp={() => { const next = moved(ids, index, -1); if (next) reorder.mutate(next) }}
                        onMoveDown={() => { const next = moved(ids, index, 1); if (next) reorder.mutate(next) }}
                        onEdit={() => setEditing(toForm(section))}
                        onDelete={() => remove.mutate(section.id)}
                      />
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table>
        ) : (
          <EmptyRow loading={isLoading} />
        )}
      </ListShell>

      <RecordDrawer
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing?.id ? t("bonanza.common.edit") : t("bonanza.sections.add")}
        description={t(`bonanza.sections.surfaces.${editing?.surface ?? surface}`)}
        fields={fields}
        initial={editing ?? {}}
        saving={save.isPending}
        onSave={(values) =>
          save.mutate(
            {
              id: values.id,
              data: {
                ...clean(pick(values, SAVED_FIELDS)),
                settings: toSettings(values),
                // A new section goes on the home page being shown.
                ...(values.id ? {} : { surface }),
              },
            },
            { onSuccess: () => setEditing(null) }
          )
        }
      />
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Site content",
  icon: DocumentText,
})

export default HomepageSectionsPage
