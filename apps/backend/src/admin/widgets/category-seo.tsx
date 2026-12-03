import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProductCategory, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { FormFields } from "../components/record-form"
import { SeoFields } from "../components/seo-fields"
import { sdk } from "../lib/sdk"

type Metadata = Record<string, unknown>

/**
 * The picture the shop's menu and category tiles show for this category,
 * kept in `metadata.menu_image`. Without one the shop shows a product of the
 * category.
 */
const MenuImage = ({
  metadata,
  saving,
  onSave,
}: {
  metadata: Metadata
  saving: boolean
  onSave: (metadata: Metadata) => void
}) => {
  const { t } = useTranslation()
  const [value, setValue] = useState(String(metadata.menu_image ?? ""))
  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">{t("bonanza.categories.menuImage")}</Heading>
        <Text size="small" className="text-ui-fg-subtle mt-1">
          {t("bonanza.categories.menuImageHint")}
        </Text>
      </div>
      <form
        className="flex flex-col gap-5 px-6 py-4"
        onSubmit={(event) => {
          event.preventDefault()
          const { menu_image: _previous, ...rest } = metadata
          const url = value.trim()
          onSave(url ? { ...rest, menu_image: url } : rest)
        }}
      >
        <FormFields
          fields={[{ name: "menu_image", label: t("bonanza.fields.image"), type: "image" }]}
          values={{ menu_image: value }}
          onChange={(_name, next) => setValue(String(next ?? ""))}
        />
        <div>
          <Button type="submit" size="small" variant="secondary" isLoading={saving}>
            {t("bonanza.common.save")}
          </Button>
        </div>
      </form>
    </Container>
  )
}

const CategorySeoWidget = ({ data: category }: DetailWidgetProps<AdminProductCategory>) => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // Category metadata is replaced as a whole on every save, so each form
  // saves on top of the latest copy: the one the last save returned.
  const [metadata, setMetadata] = useState<Metadata>(category.metadata ?? {})
  const save = useMutation({
    mutationFn: (next: Metadata) => sdk.admin.productCategory.update(category.id, { metadata: next }),
    onSuccess: ({ product_category }) => {
      setMetadata(product_category.metadata ?? {})
      // The dashboard keeps categories under this query key.
      void queryClient.invalidateQueries({ queryKey: ["categories"] })
      toast.success(t("bonanza.common.saved"))
    },
    onError: (error) => toast.error((error as Error).message),
  })
  return (
    <div className="flex flex-col gap-3">
      <MenuImage metadata={metadata} saving={save.isPending} onSave={save.mutate} />
      <SeoFields metadata={metadata} saving={save.isPending} onSave={save.mutate} />
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "product_category.details",
})

export default CategorySeoWidget
