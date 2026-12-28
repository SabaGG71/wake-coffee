import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRightIcon, ExternalLinkIcon } from "lucide-react"
import { getPaths, listEdits, readLayoutForEditing, readPages, readStoredContent } from "@/cms/content"
import { resolveHref } from "@/cms/paths"
import { SECTIONS } from "@/cms/sections"
import { BLOCK_TYPES, PAGE_HEADER, defFor, hasSample } from "@/cms/blocks"
import { ITEM_LABELS, ITEM_PARTS, headerKeyOf, isBlockKey, isCustomPage, isLayoutPage } from "@/cms/layout"
import { checkBeforePublish } from "@/cms/pages"
import { PAGES, type Field, type ImageValue } from "@/cms/types"
import { thumbnail } from "@/lib/assets"
import { cn } from "@/lib/utils"
import { Badge, Card, PageHeader, btn, timeAgo } from "@/components/admin/ui"
import { LayoutEditor, type LayoutRow } from "@/components/admin/layout-editor"
import { MadePageHeader } from "@/components/admin/made-page-header"
import { PublishCard } from "@/components/admin/publish-card"

// The first photo a section shows now: a photo field, or the first photo in a list.
function firstPhoto(fields: Field[], value: Record<string, unknown>) {
  for (const field of fields) {
    if (field.type === "image") {
      const src = (value[field.key] as ImageValue | undefined)?.src
      if (src) return thumbnail(src)
    }
    if (field.type === "list") {
      const image = field.item.find((f) => f.type === "image")
      const items = (value[field.key] as Record<string, unknown>[] | undefined) ?? []
      const src = image && items.map((item) => (item[image.key] as ImageValue | undefined)?.src).find(Boolean)
      if (src) return thumbnail(src)
    }
  }
  return null
}

export default async function PageSections({ params }: { params: Promise<{ page: string }> }) {
  const { page: key } = await params
  const [editList, stored, paths, madePages] = await Promise.all([listEdits(), readStoredContent(), getPaths(), readPages()])
  const made = madePages.find((p) => p.key === key)
  const page = made ? { key: made.key, title: made.name, path: made.key, description: "" } : PAGES.find((p) => p.key === key)
  if (!page) notFound()

  const edits = new Map(editList.map((e) => [e.key, e.updatedAt]))
  const live = resolveHref(page.path, paths)
  const header = made ? (
    <MadePageHeader page={made} tab="sections" />
  ) : (
    <PageHeader
      title={page.title}
      description={
        isLayoutPage(page.key)
          ? `${page.description} Use the arrows to change the order, hide a section, or add a new one.`
          : `${page.description} Pick a part to change it.`
      }
      actions={
        page.key !== "settings" && (
          <>
            <a href={live} target="_blank" rel="noopener noreferrer" className={cn(btn.base, btn.secondary)}>
              View page <ExternalLinkIcon className="size-4" aria-hidden />
            </a>
            <Link href={`/admin/visual?page=${encodeURIComponent(page.path)}`} className={cn(btn.base, btn.primary)}>
              Edit on the page
            </Link>
          </>
        )
      }
    />
  )

  // Site settings: a plain list, nothing to arrange.
  if (!isLayoutPage(page.key)) {
    const sections = SECTIONS.filter((s) => s.page === page.key)
    return (
      <>
        {header}
        <Card className="overflow-hidden">
          <ul className="divide-y divide-ink/[0.07]">
            {sections.map((section) => {
              const edited = edits.get(section.key)
              return (
                <li key={section.key}>
                  <Link href={`/admin/edit/${section.key}`} className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-[#faf9f6] sm:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-[0.9375rem] font-semibold text-ink">{section.title}</span>
                        {edited ? <Badge tone="edited">Changed {timeAgo(edited)}</Badge> : <Badge>Original</Badge>}
                      </span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-slate">{section.description}</span>
                    </span>
                    <ChevronRightIcon className="size-5 shrink-0 text-slate/40 transition-colors group-hover:text-teal-deep" aria-hidden />
                  </Link>
                </li>
              )
            })}
          </ul>
        </Card>
      </>
    )
  }

  const layout = await readLayoutForEditing(page.key)
  // A new page's sections are all written the moment it's made. Only what was
  // changed after that counts as changed.
  const changed = (id: string) => {
    const at = edits.get(id)
    return at && !(made && Date.parse(at) - Date.parse(made.createdAt) < 5000) ? timeAgo(at) : null
  }
  const rowFor = (id: string, fixed?: "top" | "bottom"): LayoutRow | null => {
    if (isBlockKey(id)) {
      const block = layout.blocks[id]
      if (!block) return null
      const type = BLOCK_TYPES[block.type]
      const heading = block.title.trim()
      const named = Boolean(heading) && !hasSample(heading)
      return {
        id,
        title: named ? heading : type.label,
        description: named ? type.label : type.description,
        thumb: firstPhoto(type.fields, { ...type.defaults, ...stored[id] }),
        edited: changed(id),
        sample: hasSample(stored[id]),
        block: true,
      }
    }
    const def = defFor(id)
    if (!def) return null
    const parts = ITEM_PARTS[id]
    const latest = (parts ?? [id])
      .map((k) => edits.get(k))
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1)
    return {
      id,
      fixed,
      title: ITEM_LABELS[id] ?? def.title,
      description:
        fixed === "bottom" && def.page !== page.key ? "The same quote form as at the bottom of the home page." : def.description,
      thumb: firstPhoto(def.fields as Field[], { ...def.defaults, ...stored[id] }),
      edited: latest ? (id === layout.top ? changed(id) : timeAgo(latest)) : null,
      sample: id === layout.top && hasSample(stored[id]),
      block: false,
      parts: parts?.map((k) => ({ id: k, title: defFor(k)?.title ?? k })),
    }
  }
  const ids: [string, "top" | "bottom" | undefined][] = [
    [layout.top, "top"],
    ...layout.items.map((item): [string, undefined] => [item.id, undefined]),
    ...(layout.bottom ? [[layout.bottom, "bottom"] as [string, "bottom"]] : []),
  ]
  const rows: Record<string, LayoutRow> = {}
  for (const [id, fixed] of ids) {
    const row = rowFor(id, fixed)
    if (row) rows[id] = row
  }

  // What's worth doing before a draft goes live.
  const samples = [{ id: layout.top }, ...layout.items].flatMap((item) => (!item.hidden && rows[item.id]?.sample ? [rows[item.id].title] : []))

  return (
    <>
      {header}
      {made?.status === "draft" && (
        <PublishCard
          page={made.key}
          name={made.name}
          check={checkBeforePublish(made, { ...PAGE_HEADER.defaults, ...stored[headerKeyOf(made.key)] }, samples)}
        />
      )}
      {!isCustomPage(page.key) && page.key !== "home" && (
        <p className="-mt-4 mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate">
          Web address: <code className="rounded-md bg-white px-2 py-0.5 font-mono text-[0.8125rem] text-ink ring-1 ring-ink/10">{live}</code>
          <Link href="/admin/edit/settings.pages" className="font-medium text-teal-deep hover:underline">
            Change it
          </Link>
        </p>
      )}
      <LayoutEditor key={page.key} page={page.key} rows={rows} initial={layout.items} draft={made?.status === "draft"} />
    </>
  )
}
