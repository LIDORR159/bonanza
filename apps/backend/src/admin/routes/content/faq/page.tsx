import { StatusBadge, Table } from "@medusajs/ui"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { ContentTabs } from "../../../components/content-tabs"
import { EmptyRow, ListShell, moved, RowActions } from "../../../components/list-shell"
import { RecordDrawer, type FieldSpec } from "../../../components/record-form"
import { clean, useList, useRemove, useReorder, useSave } from "../../../lib/api"
import { forSave, nextRank, publishState, STATE_COLOR, statusOptions } from "../../../lib/options"

const PATH = "/admin/cms/faq"
const SAVED_FIELDS = ["question", "answer", "status", "rank"] as const

/** The shop's questions and answers, shown by the home page's FAQ section. */
const FaqPage = () => {
  const { t } = useTranslation()
  const { data, isLoading } = useList(PATH, "faq_items", { limit: 200 })
  const save = useSave(PATH, t("bonanza.common.saved"))
  const remove = useRemove(PATH, t("bonanza.common.deleted"))
  const reorder = useReorder(PATH, "/admin/cms/faq-order")
  const [editing, setEditing] = useState<Record<string, any> | null>(null)

  const rows = data?.rows ?? []
  const ids = rows.map((row) => row.id)

  const fields: FieldSpec[] = [
    { name: "question", label: t("bonanza.faq.question"), required: true },
    { name: "answer", label: t("bonanza.faq.answer"), hint: t("bonanza.faq.answerHint"), type: "textarea", required: true },
    { name: "status", label: t("bonanza.common.status"), type: "select", options: statusOptions(t) },
  ]

  return (
    <div className="flex flex-col gap-3">
      <ContentTabs />
      <ListShell
        heading={t("bonanza.faq.heading")}
        description={t("bonanza.faq.description")}
        addLabel={t("bonanza.faq.add")}
        onAdd={() => setEditing({ status: "draft", rank: nextRank(rows) })}
      >
        {rows.length ? (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>{t("bonanza.faq.question")}</Table.HeaderCell>
                <Table.HeaderCell>{t("bonanza.faq.answer")}</Table.HeaderCell>
                <Table.HeaderCell>{t("bonanza.common.status")}</Table.HeaderCell>
                <Table.HeaderCell />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map((item, index) => {
                const state = publishState(item)
                return (
                  <Table.Row key={item.id}>
                    <Table.Cell>
                      <span className="txt-compact-small-plus">{item.question}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-ui-fg-subtle line-clamp-1 max-w-md">{item.answer}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge color={STATE_COLOR[state]}>{t(`bonanza.common.${state}`)}</StatusBadge>
                    </Table.Cell>
                    <Table.Cell>
                      <RowActions
                        onMoveUp={() => { const next = moved(ids, index, -1); if (next) reorder.mutate(next) }}
                        onMoveDown={() => { const next = moved(ids, index, 1); if (next) reorder.mutate(next) }}
                        onEdit={() => setEditing(item)}
                        onDelete={() => remove.mutate(item.id)}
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
        title={editing?.id ? t("bonanza.common.edit") : t("bonanza.faq.add")}
        fields={fields}
        initial={editing ?? {}}
        saving={save.isPending}
        onSave={(values) =>
          save.mutate(
            { id: values.id, data: clean(forSave(values, SAVED_FIELDS)) },
            { onSuccess: () => setEditing(null) }
          )
        }
      />
    </div>
  )
}

export default FaqPage
