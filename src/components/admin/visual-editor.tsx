"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  CheckCircle2Icon,
  CopyPlusIcon,
  EyeIcon,
  EyeOffIcon,
  LoaderCircleIcon,
  MonitorIcon,
  MousePointerClickIcon,
  Redo2Icon,
  SettingsIcon,
  SmartphoneIcon,
  Trash2Icon,
  Undo2Icon,
  XIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { defFor, hasSample } from "@/cms/blocks"
import {
  addSection,
  afterSave,
  canCopy,
  change,
  countUnsaved,
  differing,
  discard,
  duplicateSection,
  moveSection,
  redo,
  removeSection,
  setColor,
  setField,
  showSection,
  startDraft,
  undo,
  unsaved,
  valueOf,
  type Changes,
  type Draft,
} from "@/cms/draft"
import { ITEM_LABELS, isBlockKey, isCustomPage, layoutItemOf, layoutOf, type LayoutPage } from "@/cms/layout"
import { linkOptions, sectionLinks } from "@/cms/links"
import { colorCssOf, itemsOf, pagesOf, siteOf, type Rows } from "@/cms/rows"
import { findSection } from "@/cms/sections"
import { isBackground } from "@/cms/surface"
import type { ImageValue, Row } from "@/cms/types"
import { fieldAt, getAt } from "@/cms/visual"
import { saveChanges } from "@/app/admin/actions"
import { moveWithArrows } from "@/components/admin/arrows"
import { FieldControl, LinkOptions, SectionPicture, emptyValue } from "@/components/admin/fields"
import { READY } from "@/components/admin/live-page"
import { openFrame, pageOfKey, type Editor, type PageFrame, type SectionAct } from "@/components/admin/page-frame"
import { PhotoPicker } from "@/components/admin/photo-picker"
import { SectionFields, type FieldsTab } from "@/components/admin/section-fields"
import { SectionLibrary } from "@/components/admin/section-library"
import { btn } from "@/components/admin/ui"
import { SectionView } from "@/components/page-view"

type Tab = { path: string; label: string; page: LayoutPage; draft?: boolean }
const BUILT_IN: Tab[] = [
  { path: "/", label: "Home", page: "home" },
  { path: "/menu", label: "Menu", page: "menu" },
  { path: "/quote", label: "Quote", page: "quote" },
]
const NEW_PAGE = "new"

// "Computer" shows the page this wide at least, smaller when there's less room
// (the panel is open), so it never turns into the tablet layout meanwhile.
const COMPUTER = 1280
const PANEL_FITS = 900
// How much smaller a computer's page is drawn to fit the room it has.
const scaleOf = (room: HTMLElement) => (window.innerWidth < PANEL_FITS ? 1 : Math.min(1, room.clientWidth / COMPUTER))

type Picking = { key: string; path: string } | { key: string; list: string }

const LEAVE = "You have changes that aren’t saved. Leave anyway?"

export function VisualEditor({ rows: stored }: { rows: Rows }) {
  const router = useRouter()

  // ---- What's changed. The ref is always the latest, for the page's own events.
  const [draft, setDraft] = useState(() => startDraft(stored))
  const latest = useRef(draft)
  const { rows } = draft

  const made = useMemo(() => pagesOf(rows), [rows])
  const tabs: Tab[] = [...BUILT_IN, ...made.map((p) => ({ path: `/${p.key}`, label: p.name, page: p.key, draft: p.status === "draft" }))]
  const asked = useSearchParams().get("page")
  const [path, setPath] = useState(() => (tabs.some((t) => t.path === asked) ? asked! : "/"))
  const tab = tabs.find((t) => t.path === path) ?? tabs[0]
  const page = tab.page

  const [device, setDevice] = useState<"desktop" | "phone">("desktop")
  const [panel, setPanel] = useState<{ key: string; path?: string } | null>(null)
  const [panelTab, setPanelTab] = useState<FieldsTab>("content")
  // Counts up when the fields have to start over, like after Undo.
  const [version, setVersion] = useState(0)
  const [picking, setPicking] = useState<Picking | null>(null)
  const [adding, setAdding] = useState<{ after: string | null } | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null)

  const frame = useRef<HTMLIFrameElement>(null)
  const site = useRef<PageFrame | null>(null)
  const desk = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  // A section to bring into view once it's on the page.
  const reveal = useRef<{ id: string; always?: boolean } | null>(null)

  const changes = countUnsaved(draft)

  const update = useCallback((next: Draft) => {
    if (next === latest.current) return
    latest.current = next
    setDraft(next)
    setNotice(null)
  }, [])
  const apply = useCallback((made: Changes, tag?: string) => update(change(latest.current, made, tag)), [update])

  // One field of a section. Typing in it counts as one step, every choice as
  // one of its own.
  const setAt = useCallback(
    (key: string, at: string, value: unknown) => {
      const now = valueOf(latest.current.rows, key)
      const { type } = fieldAt(defFor(key, now)?.fields ?? [], at) ?? {}
      const choice = type === "background" ? isBackground(String(value)) : type === "select" || type === "toggle" || type === "link" || type === "image"
      apply({ [key]: setField(now, at, value) }, choice ? undefined : `${key}:${at}`)
    },
    [apply],
  )

  const goTo = useCallback((next: string) => {
    setPanel(null)
    setPath(next)
  }, [])

  // Undo, Redo and Discard: shows what changed, on its own page.
  const step = useCallback(
    (to: (draft: Draft) => Draft) => {
      const before = latest.current
      const next = to(before)
      if (next === before) return
      update(next)
      setVersion((v) => v + 1)
      const pages = differing(before.rows, next.rows).map((key) => ({ key, page: pageOfKey(next.rows[key] ? next.rows : before.rows, key) }))
      if (!pages.length || pages.some((p) => p.page === null || p.page === page)) {
        const section = pages.find((p) => p.page === page && next.rows[p.key] && !p.key.startsWith("layout."))
        const id = section && (layoutItemOf(page, section.key) ?? section.key)
        if (id) reveal.current = { id }
      } else goTo(BUILT_IN.find((t) => t.page === pages[0].page)?.path ?? `/${pages[0].page}`)
    },
    [update, goTo, page],
  )

  // ---- Sections ------------------------------------------------------------------

  const act = useCallback(
    (name: SectionAct, id: string) => {
      const now = latest.current.rows
      if (name === "up" || name === "down") {
        reveal.current = { id, always: true }
        return apply(moveSection(now, page, id, name === "up" ? -1 : 1))
      }
      if (name === "hide" || name === "show") return apply(showSection(now, page, id, name === "show"))
      if (name === "copy") {
        const copy = duplicateSection(now, page, id)
        if (!copy) return
        reveal.current = { id: copy.id, always: true }
        setPanel({ key: copy.id })
        return apply(copy.changes)
      }
      setPanel((open) => (open?.key === id ? null : open))
      apply(removeSection(now, page, id))
      setNotice({ kind: "ok", text: "Section deleted. Undo brings it back." })
    },
    [apply, page],
  )

  const add = (row: Row) => {
    const { id, changes } = addSection(latest.current.rows, page, row, adding!.after, false)
    reveal.current = { id, always: true }
    setAdding(null)
    setPanelTab("content")
    setPanel({ key: id })
    apply(changes)
  }

  const changeTop = (design: string) => {
    const { top } = layoutOf(page)
    reveal.current = { id: top, always: true }
    setAdding(null)
    setPanelTab("design")
    setPanel({ key: top })
    apply({ [top]: setField(valueOf(latest.current.rows, top), "design", design) })
  }

  // ---- Saving ----------------------------------------------------------------------

  const save = useCallback(async () => {
    const sent = unsaved(latest.current)
    if (saving || !Object.keys(sent).length) return
    // Example text doesn't go live unnoticed.
    const now = latest.current.rows
    const unfinished = Object.entries(sent).find(([key, row]) => {
      if (!row || !isBlockKey(key) || !hasSample(row)) return false
      const on = row.page as LayoutPage
      const live = !isCustomPage(on) || pagesOf(now).find((p) => p.key === on)?.status === "published"
      return live && !itemsOf(now, on).find((item) => item.id === key)?.hidden
    })
    if (unfinished && !window.confirm(`“${defFor(unfinished[0], unfinished[1])!.title}” still has example text. Put it on the site anyway?`)) {
      setPanel({ key: unfinished[0] })
      return
    }
    setSaving(true)
    setNotice(null)
    const result = await saveChanges(JSON.stringify(sent)).catch(() => ({ ok: false as const, error: "It didn’t save. Check your connection and try again." }))
    setSaving(false)
    if (result.ok) update(afterSave(latest.current, sent, result.data))
    setNotice(result.ok ? { kind: "ok", text: tab.draft ? "Saved. The page is still a draft." : "Saved. It’s on the site now." } : { kind: "error", text: result.error })
  }, [saving, tab.draft, update])

  // Ctrl or Cmd with S, Z, Shift+Z or Y, here and in the page. In a text field
  // Undo is the field's own.
  const shortcut = useCallback(
    (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return false
      const key = event.key.toLowerCase()
      if (key === "s") {
        save()
        return true
      }
      const target = event.target as HTMLElement
      if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return false
      if (key !== "z" && key !== "y") return false
      step(key === "y" || event.shiftKey ? redo : undo)
      return true
    },
    [save, step],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => shortcut(event) && event.preventDefault()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shortcut])

  useEffect(() => {
    if (!changes) return
    const onLeave = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", onLeave)
    return () => window.removeEventListener("beforeunload", onLeave)
  }, [changes])

  // ---- The page in the frame ---------------------------------------------------------

  // What its clicks and keys do. Kept fresh, so the page is wired up only once.
  const editor = useRef<Editor>(null!)
  useEffect(() => {
    editor.current = {
      rows: () => latest.current.rows,
      setText: setAt,
      setColor: (key, at, color) => apply({ [key]: setColor(valueOf(latest.current.rows, key), at, color) }, `${key}:${at}:color`),
      restore: (key, row) => apply({ [key]: row ?? null }),
      open: (key, at) => {
        // Custom code opens with everything there is about it.
        const code = at && fieldAt(defFor(key, latest.current.rows[key])?.fields ?? [], at)?.type === "code"
        if (code) setPanelTab("content")
        setPanel({ key, path: code ? undefined : at })
      },
      pickPhoto: (key, at) => setPicking({ key, path: at }),
      addPhoto: (key, list) => setPicking({ key, list }),
      removePhoto: (key, list, index) => {
        const photos = getAt(valueOf(latest.current.rows, key), list) as unknown[]
        apply({ [key]: setField(valueOf(latest.current.rows, key), list, photos.filter((_, i) => i !== index)) })
        setNotice({ kind: "ok", text: "Photo removed. Undo brings it back." })
      },
      addSection: (after) => setAdding({ after }),
      section: act,
      shortcut,
    }
  }, [setAt, apply, act, shortcut])

  // The page says when React is done with it (live-page.tsx). On a slow computer
  // that can be before this is listening, so it looks first.
  useEffect(() => {
    const open = () => {
      const win = frame.current?.contentWindow
      if (!win?.cmsFrame || !win.document.documentElement.hasAttribute(READY)) return
      site.current?.close()
      const live: Editor = {
        rows: () => editor.current.rows(),
        setText: (...args) => editor.current.setText(...args),
        setColor: (...args) => editor.current.setColor(...args),
        restore: (...args) => editor.current.restore(...args),
        open: (...args) => editor.current.open(...args),
        pickPhoto: (...args) => editor.current.pickPhoto(...args),
        addPhoto: (...args) => editor.current.addPhoto(...args),
        removePhoto: (...args) => editor.current.removePhoto(...args),
        addSection: (...args) => editor.current.addSection(...args),
        section: (...args) => editor.current.section(...args),
        shortcut: (...args) => editor.current.shortcut(...args),
      }
      site.current = openFrame(win, win.cmsFrame, live)
      site.current.draw()
    }
    open()
    window.addEventListener(READY, open)
    return () => {
      window.removeEventListener(READY, open)
      site.current?.close()
      site.current = null
    }
  }, [path])

  // Good news goes away by itself. What went wrong stays until it's read.
  useEffect(() => {
    if (notice?.kind !== "ok") return
    const timer = setTimeout(() => setNotice(null), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  // Every change shows on the page right away.
  useEffect(() => {
    site.current?.draw()
  }, [rows])

  // The panel opens with a new section and leaves the page less room. For a moment
  // the page has the layout of a narrow screen, with everything somewhere else, so
  // this waits until the page has its size.
  useEffect(() => {
    if (!reveal.current || scaleOf(desk.current!) !== scale) return
    const { id, always } = reveal.current
    reveal.current = null
    site.current?.reveal(id, always)
  }, [rows, scale])

  useEffect(() => {
    const element = desk.current!
    const fit = () => setScale(scaleOf(element))
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // ---- The panel -----------------------------------------------------------------------

  const panelDef = panel && (!isBlockKey(panel.key) || rows[panel.key]) ? defFor(panel.key, rows[panel.key]) : null
  const panelValue = panel && panelDef ? valueOf(rows, panel.key) : {}
  const panelField = panel?.path && panelDef ? fieldAt(panelDef.fields, panel.path) : null
  // The section on the page that the panel's part belongs to, for Show and Hide.
  const panelItem = panel ? layoutItemOf(page, panel.key) : null
  const hidden = Boolean(panelItem && itemsOf(rows, page).find((item) => item.id === panelItem)?.hidden)
  const panelItemName = panelItem ? (ITEM_LABELS[panelItem] ?? (panelItem === panel?.key ? panelDef?.title : findSection(panelItem)?.title) ?? "") : ""

  const still = useMemo(() => siteOf(rows, { still: true }), [rows])
  // The ready designs, each drawn with what the section says now.
  const picture = (with_: Row) => (
    <SectionView rows={{ ...rows, [panel!.key]: { ...panelValue, ...with_ } }} id={panelItem ?? panel!.key} site={still} />
  )

  const picked = picking && "path" in picking ? (getAt(valueOf(rows, picking.key), picking.path) as ImageValue | undefined) : undefined

  const guard = (event: React.MouseEvent) => {
    if (changes && !window.confirm(LEAVE)) event.preventDefault()
  }

  const pageSelect = (label: string, options: Tab[], className: string) => (
    <select
      value={options.some((t) => t.path === path) ? path : ""}
      onChange={(e) => {
        if (e.target.value !== NEW_PAGE) goTo(e.target.value)
        else if (!changes || window.confirm(LEAVE)) router.push("/admin/pages/new")
      }}
      aria-label={label}
      className={cn(
        "h-9 min-w-0 rounded-lg border bg-white px-2.5 font-medium outline-none focus-visible:border-teal focus-visible:ring-3 focus-visible:ring-teal/20",
        options.some((t) => t.path === path) ? "border-teal text-ink" : "border-ink/15 text-slate",
        className,
      )}
    >
      <option value="" disabled hidden>
        {label}
      </option>
      {options.map((t) => (
        <option key={t.path} value={t.path}>
          {t.label}
          {t.draft ? " (draft)" : ""}
        </option>
      ))}
      <option value={NEW_PAGE}>New page…</option>
    </select>
  )

  return (
    <div className="flex h-dvh flex-col bg-[#e9e7e1]">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-ink/10 bg-white px-3 sm:gap-3 sm:px-4">
        <Link href="/admin" onClick={guard} aria-label="Editor" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-teal-deep hover:bg-mint">
          <span aria-hidden>←</span> <span className="max-sm:hidden">Editor</span>
        </Link>
        <span className="h-6 w-px shrink-0 bg-ink/10 max-sm:hidden" aria-hidden />
        {/* Every page in one list where there's no room for more. */}
        {pageSelect("Page", tabs, "flex-1 text-sm sm:max-w-60 lg:hidden")}
        <div className="hidden shrink-0 rounded-lg bg-[#f0eee9] p-1 text-sm font-medium lg:inline-flex" role="tablist" aria-label="Page" onKeyDown={moveWithArrows}>
          {BUILT_IN.map((t, i) => (
            <button
              key={t.path}
              type="button"
              role="tab"
              aria-selected={path === t.path}
              tabIndex={path === t.path || (isCustomPage(page) && !i) ? 0 : -1}
              onClick={() => path !== t.path && goTo(t.path)}
              className={cn("rounded-md px-3 py-1 transition-colors", path === t.path ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink")}
            >
              {t.label}
            </button>
          ))}
        </div>
        {pageSelect("Your pages", tabs.slice(BUILT_IN.length), "hidden max-w-44 text-sm lg:block")}
        {tab.draft && (
          <Link
            href={`/admin/pages/${page}`}
            onClick={guard}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#fdf7e1] px-3 text-sm font-medium text-[#7a5c07] ring-1 ring-[#ecd58c] hover:bg-[#faf0cc] lg:inline-flex"
          >
            Draft. <span className="underline underline-offset-2">Publish it</span>
          </Link>
        )}
        {isCustomPage(page) && (
          <Link href={`/admin/pages/${page}/settings`} onClick={guard} title="Address and Google" aria-label="Address and Google" className="hidden size-9 shrink-0 items-center justify-center rounded-lg text-slate hover:bg-[#f0eee9] hover:text-ink sm:inline-flex">
            <SettingsIcon className="size-4" aria-hidden />
          </Link>
        )}
        <p className="ml-2 hidden min-w-0 flex-1 items-center gap-2 text-sm text-slate 2xl:flex">
          <MousePointerClickIcon className="size-4 shrink-0 text-teal" aria-hidden />
          <span className="truncate">Click text or a photo to change it. Point at a section to move, copy or hide it.</span>
        </p>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="hidden rounded-lg bg-[#f0eee9] p-1 sm:inline-flex" role="group" aria-label="Preview size">
            {(
              [
                ["desktop", MonitorIcon, "Computer"],
                ["phone", SmartphoneIcon, "Phone"],
              ] as const
            ).map(([d, Icon, label]) => (
              <button
                key={d}
                type="button"
                onClick={() => setDevice(d)}
                aria-pressed={device === d}
                aria-label={label}
                title={label}
                className={cn("inline-flex size-8 items-center justify-center rounded-md", device === d ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink")}
              >
                <Icon className="size-4" aria-hidden />
              </button>
            ))}
          </div>
          <div className="flex" role="group" aria-label="Steps">
            {(
              [
                ["Undo", Undo2Icon, undo, draft.past.length],
                ["Redo", Redo2Icon, redo, draft.future.length],
              ] as const
            ).map(([label, Icon, to, steps]) => (
              <button
                key={label}
                type="button"
                onClick={() => step(to)}
                disabled={!steps || saving}
                aria-label={label}
                title={label}
                className="inline-flex size-9 items-center justify-center rounded-lg text-slate hover:bg-[#f0eee9] hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <Icon className="size-4" aria-hidden />
              </button>
            ))}
          </div>
          {changes > 0 && (
            <>
              <span className="hidden text-sm font-medium whitespace-nowrap text-ink xl:inline">
                {changes} unsaved change{changes === 1 ? "" : "s"}
              </span>
              <button type="button" onClick={() => step(discard)} disabled={saving} className={cn(btn.base, btn.secondary, "h-9 whitespace-nowrap max-sm:hidden")}>
                Discard
              </button>
            </>
          )}
          <button type="button" onClick={save} disabled={!changes || saving} className={cn(btn.base, btn.primary, "h-9 whitespace-nowrap")}>
            {saving && <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />}
            {saving ? "Saving…" : <>Save<span className="max-sm:sr-only"> changes</span></>}
          </button>
        </div>
      </header>

      {/* What just happened, over the page. */}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-4">
        {notice && (
          <div className={cn("pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl bg-white py-3 pr-2 pl-4 text-sm leading-6 font-medium shadow-lg ring-1 ring-ink/15", notice.kind === "error" ? "text-[#b42318]" : "text-teal-deep")}>
            {notice.kind === "ok" && <CheckCircle2Icon className="mt-1 size-4 shrink-0" aria-hidden />}
            <p className="min-w-0">{notice.text}</p>
            <button type="button" onClick={() => setNotice(null)} aria-label="Close the message" className="-my-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-slate hover:bg-[#f0eee9] hover:text-ink">
              <XIcon className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 p-0 sm:p-4">
          <div ref={desk} className="h-full">
            <iframe
              ref={frame}
              key={path}
              src={`/admin/preview${path === "/" ? "" : path}`}
              title="The site, ready to edit"
              className={cn("mx-auto block bg-white", device === "phone" ? "h-full w-[410px] rounded-[1.75rem] border-[10px] border-ink shadow-2xl" : "origin-top-left sm:rounded-lg sm:shadow-sm")}
              style={device === "phone" ? undefined : { width: `${100 / scale}%`, height: `${100 / scale}%`, scale }}
            />
          </div>
        </div>

        {panel && panelDef && (
          <aside
            className={cn("flex w-full max-w-[26rem] shrink-0 flex-col border-l border-ink/10 bg-white", panelDef.fields.some((field) => field.type === "code") && "xl:max-w-[36rem]")}
            aria-label="Edit the section"
          >
            <div className="flex items-start justify-between gap-3 border-b border-ink/10 px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate">{panelField ? panelDef.title : "Editing"}</p>
                <h2 className="truncate font-heading text-[1.0625rem] font-semibold text-ink">{panelField ? panelField.label : panelDef.title}</h2>
              </div>
              <button type="button" onClick={() => setPanel(null)} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#f0eee9]" aria-label="Close the panel">
                <XIcon className="size-5" />
              </button>
            </div>
            <LinkOptions value={linkOptions(made, page, sectionLinks(rows, itemsOf(rows, page), panel.key))}>
              <SectionPicture value={picture}>
                {/* The colors of single lines, for the small pictures. */}
                <style>{colorCssOf(rows)}</style>
                <div key={`${panel.key}:${panel.path ?? ""}:${version}`} className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
                  {panelItem && hidden && (
                    <div className="rounded-xl border border-[#ecd58c] bg-[#fdf7e1] p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <EyeOffIcon className="size-4 text-[#8a6a0c]" aria-hidden /> Hidden from the site
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate">Visitors don’t see “{panelItemName}”. Press Show it, then Save, to bring it back.</p>
                      <button type="button" onClick={() => act("show", panelItem)} className={cn(btn.base, btn.primary, "mt-3 h-9")}>
                        <EyeIcon className="size-4" aria-hidden /> Show it
                      </button>
                    </div>
                  )}
                  {panelField && panel.path ? (
                    <>
                      <FieldControl field={panelField} value={getAt(panelValue, panel.path)} onChange={(v) => setAt(panel.key, panel.path!, v)} />
                      <button type="button" onClick={() => setPanel({ key: panel.key })} className="text-sm font-medium text-teal-deep hover:underline">
                        Show everything in “{panelDef.title}”
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed text-slate">{panelDef.description}</p>
                      <SectionFields fields={panelDef.fields} value={panelValue} tab={panelTab} onTab={setPanelTab} onChange={(key, v) => setAt(panel.key, key, v)} />
                      {panelItem && (
                        <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-5">
                          {!hidden && (
                            <button type="button" onClick={() => act("hide", panelItem)} className={cn(btn.base, btn.secondary, "h-9")}>
                              <EyeOffIcon className="size-4" aria-hidden /> Hide from the site
                            </button>
                          )}
                          {canCopy(panelItem) && (
                            <button type="button" onClick={() => act("copy", panelItem)} className={cn(btn.base, btn.secondary, "h-9")}>
                              <CopyPlusIcon className="size-4" aria-hidden /> Duplicate
                            </button>
                          )}
                          {isBlockKey(panelItem) && (
                            <button type="button" onClick={() => act("remove", panelItem)} className={cn(btn.base, btn.danger, "h-9")}>
                              <Trash2Icon className="size-4" aria-hidden /> Delete section
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </SectionPicture>
            </LinkOptions>
          </aside>
        )}
      </div>

      <PhotoPicker
        open={Boolean(picking)}
        current={picked?.src ?? ""}
        onClose={() => setPicking(null)}
        onPick={(photo) => {
          setPicking(null)
          if (!picking) return
          const { key } = picking
          const value = valueOf(latest.current.rows, key)
          if ("path" in picking) return apply({ [key]: setField(value, picking.path, { src: photo.src, alt: picked?.alt || photo.alt || "" }) })
          const field = fieldAt(defFor(key, value)!.fields, picking.list)
          if (field?.type !== "list") return
          const item = Object.fromEntries(field.item.map((f) => [f.key, f.type === "image" ? { src: photo.src, alt: photo.alt ?? "" } : emptyValue(f)]))
          apply({ [key]: setField(value, picking.list, [...((getAt(value, picking.list) as unknown[]) ?? []), item]) })
        }}
      />

      <SectionLibrary open={Boolean(adding)} line="Nobody sees it until you press Save." rows={rows} page={page} onClose={() => setAdding(null)} onPick={add} onTop={changeTop} />
    </div>
  )
}
