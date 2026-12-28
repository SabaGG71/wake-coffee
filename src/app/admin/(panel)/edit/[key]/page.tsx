import { notFound } from "next/navigation"
import { getPaths, readLayoutForEditing, readPages, readSectionForEditing } from "@/cms/content"
import { linkOptions } from "@/cms/links"
import { resolveHref } from "@/cms/paths"
import { ITEM_LABELS, isHeaderKey, isLayoutPage, layoutItemOf } from "@/cms/layout"
import { findSection } from "@/cms/sections"
import { PAGES } from "@/cms/types"
import { SectionEditor, type Visibility } from "@/components/admin/section-editor"

export default async function EditSection({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const current = await readSectionForEditing(decodeURIComponent(key))
  if (!current) notFound()
  const { def, block } = current
  const [paths, made] = await Promise.all([getPaths(), readPages()])
  const custom = made.find((p) => p.key === def.page)
  const title = custom?.name ?? PAGES.find((p) => p.key === def.page)?.title
  if (!title) notFound()
  const draft = custom?.status === "draft"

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
      path={draft ? `/admin/preview/${def.path}` : resolveHref(def.path, paths)}
      back={{ href: `/admin/pages/${def.page}`, label: title }}
      fields={def.fields}
      initial={current.value}
      edited={current.edited}
      updatedAt={current.updatedAt}
      added={block ? "section" : isHeaderKey(def.key) ? "top" : null}
      visibility={visibility}
      draft={draft}
      links={linkOptions(made, def.page)}
    />
  )
}
