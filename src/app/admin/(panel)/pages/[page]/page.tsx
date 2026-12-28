import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRightIcon, CopyIcon, ExternalLinkIcon } from "lucide-react"
import { blockName, listEdits, readRows } from "@/cms/content"
import { resolveHref } from "@/cms/paths"
import { blockOf, headerOf, itemsOf, pagesOf, pathsOf } from "@/cms/rows"
import { SECTIONS } from "@/cms/sections"
import { defFor, hasSample, templateOf } from "@/cms/blocks"
import { ITEM_LABELS, ITEM_PARTS, headerKeyOf, isBlockKey, isCustomPage, isLayoutPage, layoutOf } from "@/cms/layout"
import { checkBeforePublish } from "@/cms/pages"
import { PAGES, type Field, type ImageValue } from "@/cms/types"
import { thumbnail } from "@/lib/assets"
import { cn } from "@/lib/utils"
import { Badge, Card, PageHeader, btn, timeAgo } from "@/components/admin/ui"
import { LayoutEditor, type LayoutRow } from "@/components/admin/layout-editor"
import { MadePageHeader } from "@/components/admin/made-page-header"
import { PublishCard } from "@/components/admin/publish-card"
import { Screen, Waiting } from "@/components/admin/screen"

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

type Props = { params: Promise<{ page: string }> }

export default function PageScreen({ params }: Props) {
  return (
    <Screen waiting={<Waiting title />}>
      <PageSections params={params} />
    </Screen>
  )
}

async function PageSections({ params }: Props) {
  const { page: key } = await params
  const [editList, stored] = await Promise.all([listEdits(), readRows()])
  const paths = pathsOf(stored)
  const made = pagesOf(stored).find((p) => p.key === key)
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
            <Link href={`/admin/pages/new?copy=${page.key}`} className={cn(btn.base, btn.quiet)}>
              <CopyIcon className="size-4" aria-hidden /> Copy
            </Link>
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

  const items = itemsOf(stored, page.key)
  const { top, bottom } = layoutOf(page.key)
  // A new page's sections are all written the moment it's made. Only what was
  // changed after that counts as changed.
  const changed = (id: string) => {
    const at = edits.get(id)
    return at && !(made && Date.parse(at) - Date.parse(made.createdAt) < 5000) ? timeAgo(at) : null
  }
  const rowFor = (id: string, fixed?: "top" | "bottom"): LayoutRow | null => {
    if (isBlockKey(id)) {
      const block = blockOf(stored, id)
      if (!block) return null
      const type = templateOf(block.type)
      const name = blockName(block.data)
      return {
        id,
        title: name ?? type.label,
        description: name ? type.label : type.description,
        thumb: firstPhoto(type.fields, block.data),
        code: block.type === "code",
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
      edited: latest ? (id === top ? changed(id) : timeAgo(latest)) : null,
      sample: id === top && hasSample(stored[id]),
      block: false,
      parts: parts?.map((k) => ({ id: k, title: defFor(k)?.title ?? k })),
    }
  }
  const ids: [string, "top" | "bottom" | undefined][] = [
    [top, "top"],
    ...items.map((item): [string, undefined] => [item.id, undefined]),
    ...(bottom ? [[bottom, "bottom"] as [string, "bottom"]] : []),
  ]
  const rows: Record<string, LayoutRow> = {}
  for (const [id, fixed] of ids) {
    const row = rowFor(id, fixed)
    if (row) rows[id] = row
  }

  // What's worth doing before a draft goes live.
  const samples = [{ id: top, hidden: false }, ...items].flatMap((item) => (!item.hidden && rows[item.id]?.sample ? [rows[item.id].title] : []))

  return (
    <>
      {header}
      {made?.status === "draft" && (
        <PublishCard
          page={made.key}
          name={made.name}
          check={checkBeforePublish(made, headerOf(stored, headerKeyOf(made.key)), samples)}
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
      <LayoutEditor key={page.key} page={page.key} rows={rows} content={stored} initial={items} draft={made?.status === "draft"} />
    </>
  )
}
