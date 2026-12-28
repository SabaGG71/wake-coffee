import { notFound } from "next/navigation"
import { getContact } from "@/cms/seo"
import { readBuiltInSlugs, readLayoutForEditing, readPageRows, readPages } from "@/cms/content"
import { PAGE_HEADER } from "@/cms/blocks"
import { headerKeyOf, isCustomPage } from "@/cms/layout"
import { questionsOn } from "@/cms/pages"
import { pageSchema, schemaJson } from "@/cms/schema"
import { siteUrl } from "@/lib/site-url"
import { MadePageHeader } from "@/components/admin/made-page-header"
import { PageSettings } from "@/components/admin/page-settings"

// Address, Google and sharing for a page made in the editor.
export default async function PageSettingsScreen({ params }: { params: Promise<{ page: string }> }) {
  const { page: key } = await params
  if (!isCustomPage(key)) notFound()
  const [pages, rows, builtIn, layout, contact] = await Promise.all([readPages(), readPageRows(key), readBuiltInSlugs(), readLayoutForEditing(key), getContact()])
  const page = pages.find((p) => p.key === key)
  if (!page || !rows) notFound()

  const header = { ...PAGE_HEADER.defaults, ...rows[headerKeyOf(key)] }

  return (
    <>
      <MadePageHeader page={page} tab="settings" />
      <PageSettings
        key={key}
        page={page}
        others={pages.filter((p) => p.key !== key).map(({ key: k, name, slug }) => ({ key: k, name, slug }))}
        builtIn={builtIn}
        host={new URL(siteUrl()).host}
        intro={header.intro}
        photo={header.photo}
        schema={schemaJson(pageSchema(page, header, questionsOn(rows, layout.items), contact.phoneSchema), 2)}
      />
    </>
  )
}
