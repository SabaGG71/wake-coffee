import { notFound } from "next/navigation"
import { readRows, readSectionForEditing } from "@/cms/content"
import { linkOptions, sectionLinks } from "@/cms/links"
import { resolveHref } from "@/cms/paths"
import { ITEM_LABELS, isBlockKey, isHeaderKey, isLayoutPage, layoutItemOf } from "@/cms/layout"
import { itemsOf, pagesOf, pathsOf } from "@/cms/rows"
import { findSection } from "@/cms/sections"
import { PAGES } from "@/cms/types"
import { Screen, Waiting } from "@/components/admin/screen"
import { SectionEditor, type Visibility } from "@/components/admin/section-editor"

type Props = { params: Promise<{ key: string }> }

export default function SectionScreen({ params }: Props) {
  return (
    <Screen waiting={<Waiting title />}>
      <EditSection params={params} />
    </Screen>
  )
}

async function EditSection({ params }: Props) {
  const { key } = await params
  const [current, rows] = await Promise.all([readSectionForEditing(decodeURIComponent(key)), readRows()])
  if (!current) notFound()
  const { def } = current
  const paths = pathsOf(rows)
  const made = pagesOf(rows)
  const items = isLayoutPage(def.page) ? itemsOf(rows, def.page) : []
  const custom = made.find((p) => p.key === def.page)
  const title = custom?.name ?? PAGES.find((p) => p.key === def.page)?.title
  if (!title) notFound()
  const draft = custom?.status === "draft"

  // Sections that can be hidden: whether this one is, and under what name.
  const item = layoutItemOf(def.page, def.key)
  let visibility: Visibility | null = null
  if (item && isLayoutPage(def.page)) {
    visibility = {
      page: def.page,
      item,
      hidden: Boolean(items.find((i) => i.id === item)?.hidden),
      label: item === def.key ? def.title : (ITEM_LABELS[item] ?? findSection(item)?.title ?? def.title),
    }
  }

  return (
    <SectionEditor
      sectionKey={def.key}
      page={def.page}
      rows={rows}
      title={def.title}
      description={def.description}
      path={draft ? `/admin/preview/${def.path}` : resolveHref(def.path, paths)}
      back={{ href: `/admin/pages/${def.page}`, label: title }}
      fields={def.fields}
      initial={current.value}
      edited={current.edited}
      updatedAt={current.updatedAt}
      added={isBlockKey(def.key) ? "section" : isHeaderKey(def.key) ? "top" : null}
      visibility={visibility}
      draft={draft}
      links={linkOptions(made, def.page, sectionLinks(rows, items, def.key))}
    />
  )
}
