"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState, useTransition } from "react"
import { CheckCircle2Icon, ExternalLinkIcon, EyeIcon, EyeOffIcon, LoaderCircleIcon, RotateCcwIcon, Trash2Icon } from "lucide-react"
import { cn } from "@/lib/utils"
import { setField } from "@/cms/draft"
import { layoutItemOf } from "@/cms/layout"
import type { LinkOption } from "@/cms/links"
import { siteOf, type Rows } from "@/cms/rows"
import type { Field, Row } from "@/cms/types"
import { deleteBlock, resetSection, saveChanges, setSectionVisible } from "@/app/admin/actions"
import { LinkOptions, SectionPicture } from "@/components/admin/fields"
import { Miniature } from "@/components/admin/miniature"
import { SectionFields, type FieldsTab } from "@/components/admin/section-fields"
import { SectionView } from "@/components/page-view"
import { Card, btn, timeAgo } from "@/components/admin/ui"
import { useUnsavedGuard } from "@/components/admin/use-unsaved-guard"

// Whether the section is on the site, for sections that can be hidden.
// `item` is what gets hidden: "menu.tea" hides with "Classics and tea".
export type Visibility = { page: string; item: string; hidden: boolean; label: string }

type Props = {
  sectionKey: string
  page: string
  // The whole site's, to draw the section with.
  rows: Rows
  title: string
  description: string
  path: string
  back: { href: string; label: string }
  fields: Field[]
  initial: Record<string, unknown>
  edited: boolean
  updatedAt: string | null
  // A section added in the editor: it can be deleted, and has no original.
  // "top" is the first section of a page made there: no original either, and
  // it stays with its page.
  added?: "section" | "top" | null
  visibility?: Visibility | null
  // On a page that isn't published yet, `path` is its preview.
  draft?: boolean
  links: LinkOption[]
}

export function SectionEditor({ sectionKey, page, rows, title, description, path, back, fields, initial, edited, updatedAt, added = null, visibility = null, draft = false, links }: Props) {
  const block = added === "section"
  // The site settings aren't a section of a page.
  const drawn = page !== "settings"
  const router = useRouter()
  const [value, setValue] = useState(initial)
  const [saved, setSaved] = useState(() => JSON.stringify(initial))
  const [formKey, setFormKey] = useState(0)
  const [status, setStatus] = useState<{ kind: "idle" | "saved" | "error"; message?: string }>({ kind: "idle" })
  const [meta, setMeta] = useState({ edited, updatedAt })
  const [hidden, setHidden] = useState(visibility?.hidden ?? false)
  const [tab, setTab] = useState<FieldsTab>("content")
  const [pending, start] = useTransition()

  const dirty = useMemo(() => JSON.stringify(value) !== saved, [value, saved])

  // The section as it looks now, or with another design.
  const site = useMemo(() => siteOf(rows, { still: true }), [rows])
  const picture = (with_: Row) => <SectionView rows={{ ...rows, [sectionKey]: { ...value, ...with_ } }} id={layoutItemOf(page, sectionKey) ?? sectionKey} site={site} />
  const store = async () => {
    const json = JSON.stringify(value)
    const result = await saveChanges(JSON.stringify({ [sectionKey]: value }))
    if (result.ok) {
      setSaved(json)
      setMeta({ edited: true, updatedAt: new Date().toISOString() })
    } else setStatus({ kind: "error", message: result.error })
    return result.ok
  }

  const save = () => {
    if (pending) return
    start(async () => {
      if (await store()) setStatus({ kind: "saved" })
    })
  }

  const discard = () => {
    setValue(JSON.parse(saved))
    setFormKey((k) => k + 1)
    setStatus({ kind: "idle" })
  }

  const reset = () => {
    if (!window.confirm("Bring back the original text and photos for this part? Your changes to it will be removed.")) return
    start(async () => {
      const result = await resetSection(sectionKey)
      if (result.ok) {
        setValue(result.data.value)
        setSaved(JSON.stringify(result.data.value))
        setFormKey((k) => k + 1)
        setMeta({ edited: false, updatedAt: null })
        setStatus({ kind: "saved", message: "Back to the original." })
      } else {
        setStatus({ kind: "error", message: result.error })
      }
    })
  }

  // Showing saves first, so what goes live is what's on screen.
  const setVisible = (visible: boolean) => {
    if (!visibility) return
    start(async () => {
      if (visible && dirty && !(await store())) return
      const result = await setSectionVisible(visibility.page, visibility.item, visible)
      if (result.ok) {
        setHidden(!visible)
        setStatus({ kind: "saved", message: !visible ? "Hidden. Visitors don’t see it, and your text is kept." : draft ? "Shown. The page is still a draft." : "It’s on the site now." })
      } else {
        setStatus({ kind: "error", message: result.error })
      }
    })
  }

  const remove = () => {
    if (!window.confirm("Delete this section? Its text and photo choices go with it. This can’t be undone.")) return
    start(async () => {
      const result = await deleteBlock(sectionKey)
      if (result.ok) router.push(back.href)
      else setStatus({ kind: "error", message: result.error })
    })
  }

  useUnsavedGuard(dirty)

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (dirty) save()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  return (
    <div className="pb-28">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal-deep hover:underline">
            <span aria-hidden>←</span> {back.label}
          </Link>
          <h1 className="font-heading text-[1.625rem] leading-tight font-semibold tracking-[-0.01em] text-ink">{title}</h1>
          <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-relaxed text-slate">{description}</p>
          <p className="mt-2 text-xs text-slate/80">
            {meta.edited && meta.updatedAt ? `Last saved ${timeAgo(meta.updatedAt)}` : "Showing the original text"}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {visibility && !hidden && (
            <button type="button" onClick={() => setVisible(false)} disabled={pending} className={cn(btn.base, btn.secondary)}>
              <EyeOffIcon className="size-4" aria-hidden /> Hide from the site
            </button>
          )}
          {!added && meta.edited && (
            <button type="button" onClick={reset} disabled={pending} className={cn(btn.base, btn.secondary)}>
              <RotateCcwIcon className="size-4" aria-hidden /> Reset to original
            </button>
          )}
          {block && (
            <button type="button" onClick={remove} disabled={pending} className={cn(btn.base, btn.danger)}>
              <Trash2Icon className="size-4" aria-hidden /> Delete section
            </button>
          )}
          {!hidden && (
            <a href={path} target="_blank" rel="noopener noreferrer" className={cn(btn.base, btn.secondary)}>
              {draft ? "Preview" : "View on site"} <ExternalLinkIcon className="size-4" aria-hidden />
            </a>
          )}
        </div>
      </div>

      {visibility && hidden && (
        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-[#ecd58c] bg-[#fdf7e1] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <EyeOffIcon className="mt-0.5 size-5 shrink-0 text-[#8a6a0c]" aria-hidden />
            <div>
              <p className="text-[0.9375rem] font-semibold text-ink">
                {block ? "This section is hidden for now" : `“${visibility.label}” is hidden`}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate">
                {block
                  ? "Fill it in, then press Show. Visitors only see it after that."
                  : "Visitors don’t see it. Your text is kept for when you show it again."}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setVisible(true)} disabled={pending} className={cn(btn.base, btn.primary, "shrink-0")}>
            <EyeIcon className="size-4" aria-hidden /> {draft ? (dirty ? "Save and show" : "Show it") : dirty ? "Save and show on the site" : "Show on the site"}
          </button>
        </div>
      )}

      {drawn && (
        <figure className="mb-6">
          <figcaption className="mb-2 text-sm font-medium text-slate">How it looks</figcaption>
          <div className="max-h-[24rem] overflow-y-auto overscroll-contain rounded-xl ring-1 ring-ink/15">
            <Miniature className="h-auto">{picture({})}</Miniature>
          </div>
        </figure>
      )}

      <Card key={formKey} className="p-5 sm:p-7">
        <LinkOptions value={links}>
          <SectionPicture value={picture}>
            <SectionFields fields={fields} value={value} tab={tab} onTab={setTab} onChange={(key, v) => setValue((current) => setField(current, key, v))} />
          </SectionPicture>
        </LinkOptions>
      </Card>

      {/* The save bar stays at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-white/95 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <p className="min-w-0 text-sm" role="status" aria-live="polite">
            {pending ? (
              <span className="inline-flex items-center gap-2 text-slate">
                <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Saving…
              </span>
            ) : status.kind === "error" ? (
              <span className="text-[#b42318]">{status.message}</span>
            ) : status.kind === "saved" && !dirty ? (
              <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-teal-deep">
                <CheckCircle2Icon className="size-4" aria-hidden />
                {status.message ?? (hidden ? "Saved. It stays hidden until you show it." : draft ? "Saved. The page is still a draft." : "Saved. It’s on the site now.")}
                {!hidden && (
                  <a href={path} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
                    View it
                  </a>
                )}
              </span>
            ) : dirty ? (
              <span className="font-medium text-ink">You have changes that aren’t saved</span>
            ) : (
              <span className="text-slate">No changes</span>
            )}
          </p>
          <div className="flex items-center gap-2">
            {dirty && (
              <button type="button" onClick={discard} disabled={pending} className={cn(btn.base, btn.secondary)}>
                Discard
              </button>
            )}
            <button type="button" onClick={save} disabled={!dirty || pending} className={cn(btn.base, btn.primary, "min-w-28")}>
              {pending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
