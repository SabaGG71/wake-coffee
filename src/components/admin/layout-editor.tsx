"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, CodeXmlIcon, CopyPlusIcon, EyeIcon, EyeOffIcon, LockIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { cn } from "@/lib/utils"
import { canCopy } from "@/cms/draft"
import { isCustomPage, layoutKey, type LayoutItem, type LayoutPage } from "@/cms/layout"
import type { Rows } from "@/cms/rows"
import type { Row } from "@/cms/types"
import { copyBlock, createBlock, deleteBlock, saveChanges } from "@/app/admin/actions"
import { reach } from "@/components/admin/reach"
import { SectionLibrary } from "@/components/admin/section-library"
import { Badge, Card, SaveBar, btn } from "@/components/admin/ui"
import { useUnsavedGuard } from "@/components/admin/use-unsaved-guard"

export type LayoutRow = {
  id: string
  title: string
  description: string
  thumb: string | null
  // Made from pasted HTML and CSS: an icon where the others have their photo.
  code?: boolean
  edited: string | null
  // Still shows example text from the template.
  sample?: boolean
  block: boolean
  fixed?: "top" | "bottom"
  // Items made of several editable parts ("Classics" and "Tea").
  parts?: { id: string; title: string }[]
}

// The sections of a page in order: move them, hide or show them, copy them, add
// new ones. `content` is the whole site's, for the pictures of ready sections.
export function LayoutEditor({
  page,
  rows,
  content,
  initial,
  draft = false,
}: {
  page: LayoutPage
  rows: Record<string, LayoutRow>
  content: Rows
  initial: LayoutItem[]
  draft?: boolean
}) {
  const router = useRouter()
  const [items, setItems] = useState(initial)
  const [saved, setSaved] = useState(() => JSON.stringify(initial))
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null)
  const [pending, start] = useTransition()
  const dirty = useMemo(() => JSON.stringify(items) !== saved, [items, saved])
  useUnsavedGuard(dirty)
  const top = Object.values(rows).find((r) => r.fixed === "top")
  const bottom = Object.values(rows).find((r) => r.fixed === "bottom")

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir
    if (to < 0 || to >= items.length) return
    const next = [...items]
    ;[next[index], next[to]] = [next[to], next[index]]
    setItems(next)
    setMessage(null)
  }
  const toggle = (index: number) => {
    setItems(items.map((item, i) => (i === index ? (item.hidden ? { id: item.id } : { id: item.id, hidden: true }) : item)))
    setMessage(null)
  }

  const settle = (next: LayoutItem[], text: string) => {
    setItems(next)
    setSaved(JSON.stringify(next))
    setMessage({ kind: "ok", text })
    router.refresh()
  }
  const failed = (text: string) => {
    setAdding(false)
    setMessage({ kind: "error", text })
  }
  // Keeps any unsaved order first, so nothing is lost on the way.
  const saveOrder = async () => {
    const result = await reach(saveChanges(JSON.stringify({ [layoutKey(page)]: { items, was: JSON.parse(saved) } })))
    if (!result.ok) failed(result.error)
    return result.ok && (result.data[layoutKey(page)]!.items as LayoutItem[])
  }

  const save = () =>
    start(async () => {
      const next = await saveOrder()
      if (next) settle(next, draft ? "Saved. The page is still a draft." : "Saved. The page shows the new order now.")
    })

  const add = (row: Row) =>
    start(async () => {
      if (dirty && !(await saveOrder())) return
      const result = await reach(createBlock(page, row))
      if (result.ok) router.push(`/admin/edit/${result.data.id}`)
      else failed(result.error)
    })

  const copy = (id: string) =>
    start(async () => {
      if (dirty && !(await saveOrder())) return
      const result = await reach(copyBlock(page, id))
      if (result.ok) settle(result.data.items, draft ? "Duplicated, right below it." : "Duplicated, right below it. The copy is hidden until you show it.")
      else failed(result.error)
    })

  const remove = (id: string) => {
    if (!window.confirm(`Delete “${rows[id]?.title}”? This can’t be undone.`)) return
    start(async () => {
      if (dirty && !(await saveOrder())) return
      const result = await reach(deleteBlock(id))
      if (result.ok) settle(result.data.items, "Section deleted.")
      else failed(result.error)
    })
  }

  const rowView = (row: LayoutRow, item: LayoutItem | null, index: number) => (
    <li key={row.id} className={cn("flex items-center gap-x-3 gap-y-1 px-3 py-3 max-sm:flex-wrap sm:gap-4 sm:px-4", item?.hidden && "bg-[#faf9f6]")}>
      <span className="flex w-16 shrink-0 items-center justify-center gap-0.5">
        {row.fixed ? (
          <span className="inline-flex size-8 items-center justify-center text-slate/50" title="This section stays in its place">
            <LockIcon className="size-4" aria-hidden />
          </span>
        ) : (
          <>
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#f0eee9] disabled:opacity-25" aria-label={`Move “${row.title}” up`}>
              <ArrowUpIcon className="size-4" />
            </button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#f0eee9] disabled:opacity-25" aria-label={`Move “${row.title}” down`}>
              <ArrowDownIcon className="size-4" />
            </button>
          </>
        )}
      </span>
      {row.thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.thumb} alt="" className={cn("hidden size-12 shrink-0 rounded-lg object-cover sm:block", item?.hidden && "opacity-50")} />
      ) : (
        <span className="hidden size-12 shrink-0 items-center justify-center rounded-lg bg-[#f0eee9] text-slate sm:flex" aria-hidden>
          {row.code && <CodeXmlIcon className="size-5" />}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <Link href={`/admin/edit/${row.parts?.[0]?.id ?? row.id}`} className="group flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className={cn("text-[0.9375rem] font-semibold group-hover:text-teal-deep", item?.hidden ? "text-slate" : "text-ink")}>{row.title}</span>
          {item?.hidden ? (
            <Badge>Hidden</Badge>
          ) : row.sample ? (
            <Badge tone="draft">Example text</Badge>
          ) : row.edited ? (
            <Badge tone="edited">Changed {row.edited}</Badge>
          ) : null}
          {row.block && !isCustomPage(page) && <Badge>Added</Badge>}
        </Link>
        <p className="mt-0.5 truncate text-sm text-slate">{row.description}</p>
        {row.parts && (
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {row.parts.map((part) => (
              <Link key={part.id} href={`/admin/edit/${part.id}`} className="font-medium text-teal-deep hover:underline">
                {part.title}
              </Link>
            ))}
          </p>
        )}
      </div>
      {item && (
        <span className="flex shrink-0 items-center gap-0.5 max-sm:order-1 max-sm:w-full max-sm:pl-[4.25rem]">
          <button
            type="button"
            onClick={() => toggle(index)}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm font-medium hover:bg-[#f0eee9] max-sm:h-10", item.hidden ? "text-teal-deep" : "text-slate")}
            title={item.hidden ? "Show this section on the site" : "Hide this section from the site"}
          >
            {item.hidden ? <EyeIcon className="size-4" aria-hidden /> : <EyeOffIcon className="size-4" aria-hidden />}
            {item.hidden ? "Show" : "Hide"}
          </button>
          {canCopy(row.id) && (
            <button type="button" onClick={() => copy(row.id)} disabled={pending} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#f0eee9] hover:text-ink max-sm:size-10" aria-label={`Duplicate “${row.title}”`} title="Duplicate">
              <CopyPlusIcon className="size-4" />
            </button>
          )}
          {row.block && (
            <button type="button" onClick={() => remove(row.id)} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#fef3f2] hover:text-[#b42318] max-sm:size-10" aria-label={`Delete “${row.title}”`} title="Delete">
              <Trash2Icon className="size-4" />
            </button>
          )}
        </span>
      )}
      <Link href={`/admin/edit/${row.parts?.[0]?.id ?? row.id}`} className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-slate/50 hover:bg-[#f0eee9] hover:text-teal-deep sm:-ml-3.5" aria-label={`Edit “${row.title}”`}>
        <ChevronRightIcon className="size-5" />
      </Link>
    </li>
  )

  return (
    <div className="pb-24">
      <Card className="overflow-hidden">
        <ul className="divide-y divide-ink/[0.07]">
          {top && rowView(top, null, -1)}
          {items.map((item, i) => (rows[item.id] ? rowView(rows[item.id], item, i) : null))}
          {bottom && rowView(bottom, null, -1)}
        </ul>
      </Card>
      <button type="button" onClick={() => setAdding(true)} className={cn(btn.base, btn.secondary, "mt-4 border-dashed")}>
        <PlusIcon className="size-4" aria-hidden /> Add a section
      </button>

      {(dirty || message) && (
        <SaveBar>
          <p role="status" className={cn("text-sm", message?.kind === "error" ? "text-[#b42318]" : message ? "text-teal-deep" : "font-medium text-ink")}>
            {message?.text ?? (draft ? "The order or what’s shown has changed." : "The order or what’s shown has changed. Save to put it on the site.")}
          </p>
          {dirty && (
            <div className="flex gap-2">
              <button type="button" onClick={() => setItems(JSON.parse(saved))} disabled={pending} className={cn(btn.base, btn.secondary)}>
                Discard
              </button>
              <button type="button" onClick={save} disabled={pending} className={cn(btn.base, btn.primary)}>
                {pending ? "Saving…" : "Save order"}
              </button>
            </div>
          )}
        </SaveBar>
      )}

      <SectionLibrary
        open={adding}
        busy={pending}
        line={draft ? "The page is a draft, so only you see it for now." : "It starts hidden, so you can fill it in before anyone sees it."}
        rows={content}
        page={page}
        onClose={() => setAdding(false)}
        onPick={add}
      />
    </div>
  )
}
