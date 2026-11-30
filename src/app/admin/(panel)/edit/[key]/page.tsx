import { notFound } from "next/navigation"
import { getPaths, readLayoutForEditing, readSectionForEditing } from "@/cms/content"
import { resolveHref } from "@/cms/paths"
import { ITEM_LABELS, isLayoutPage, layoutItemOf } from "@/cms/layout"
import { findSection } from "@/cms/sections"
import { PAGES } from "@/cms/types"
import { SectionEditor, type Visibility } from "@/components/admin/section-editor"

export default async function EditSection({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const current = await readSectionForEditing(decodeURIComponent(key))
  if (!current) notFound()
  const { def, block } = current
  const page = PAGES.find((p) => p.key === def.page)!
  const paths = await getPaths()

  // Sections that can be hidden: whether this one is, and under what name.
  const item = layoutItemOf(def.page, def.key)
  let visibility: Visibility | null = null
  if (item && isLayoutPage(def.page)) {
    const layout = await readLayoutForEditing(def.page)
    visibility = {
      page: def.page,
      item,
      hidden: Boolean(layout.items.find((i) => i.id === item)?.hidden),
      label: item === def.key ? def.title : (ITEM_LABELS[item] ?? findSection(item)?.title ?? def.title),
    }
  }

  return (
    <SectionEditor
      sectionKey={def.key}
      title={def.title}
      description={def.description}
      path={resolveHref(def.path, paths)}
      back={{ href: `/admin/pages/${page.key}`, label: page.title }}
      fields={def.fields}
      initial={current.value}
      edited={current.edited}
      updatedAt={current.updatedAt}
      block={Boolean(block)}
      visibility={visibility}
    />
  )
}
