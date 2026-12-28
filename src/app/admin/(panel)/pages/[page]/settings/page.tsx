import { notFound } from "next/navigation"
import { readRows } from "@/cms/content"
import { headerKeyOf, isCustomPage } from "@/cms/layout"
import { questionsOn } from "@/cms/pages"
import { headerOf, itemsOf, pagesOf, sectionOf, siteOf } from "@/cms/rows"
import { pageSchema, schemaJson } from "@/cms/schema"
import { siteUrl } from "@/lib/site-url"
import { MadePageHeader } from "@/components/admin/made-page-header"
import { PageSettings } from "@/components/admin/page-settings"
import { Screen, Waiting } from "@/components/admin/screen"

type Props = { params: Promise<{ page: string }> }

// Address, Google and sharing for a page made in the editor.
export default function PageSettingsScreen({ params }: Props) {
  return (
    <Screen waiting={<Waiting title />}>
      <Settings params={params} />
    </Screen>
  )
}

async function Settings({ params }: Props) {
  const { page: key } = await params
  if (!isCustomPage(key)) notFound()
  const rows = await readRows()
  const pages = pagesOf(rows)
  const page = pages.find((p) => p.key === key)
  if (!page) notFound()

  const header = headerOf(rows, headerKeyOf(key))
  const { menu, quote } = sectionOf(rows, "settings.pages")

  return (
    <>
      <MadePageHeader page={page} tab="settings" />
      <PageSettings
        key={key}
        page={page}
        others={pages.filter((p) => p.key !== key).map(({ key: k, name, slug }) => ({ key: k, name, slug }))}
        builtIn={{ menu, quote }}
        host={new URL(siteUrl()).host}
        intro={header.intro}
        photo={header.photo}
        schema={schemaJson(pageSchema(page, header, questionsOn(rows, itemsOf(rows, key)), siteOf(rows).contact.phoneSchema), 2)}
      />
    </>
  )
}
