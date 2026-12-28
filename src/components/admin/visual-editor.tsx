"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { CheckCircle2Icon, EyeIcon, EyeOffIcon, LoaderCircleIcon, MonitorIcon, MousePointerClickIcon, SmartphoneIcon, Trash2Icon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { findPhoto } from "@/lib/assets"
import { findSection } from "@/cms/sections"
import { defFor, type BlockTypeKey } from "@/cms/blocks"
import { ITEM_LABELS, isBlockKey, isCustomPage, isHeaderKey, layoutItemOf, layoutOf, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { linkOptions } from "@/cms/links"
import type { PageInfo } from "@/cms/pages"
import { PALETTE, colorValue, normalizeHex, paletteHex } from "@/cms/palette"
import { toDoc } from "@/cms/rich"
import type { Field, ImageValue, Rich, RichNode, SectionDef } from "@/cms/types"
import { fieldAt, getAt, parseMark, setAt } from "@/cms/visual"
import { createBlock, deleteBlock, loadLayout, loadSection, saveLayout, saveSection } from "@/app/admin/actions"
import { FieldControl, LinkOptions, emptyValue } from "@/components/admin/fields"
import { PhotoPicker } from "@/components/admin/photo-picker"
import { SectionTypes } from "@/components/admin/section-types"
import { btn } from "@/components/admin/ui"

type Tab = { path: string; label: string; page: LayoutPage; draft?: boolean }
const BUILT_IN: Tab[] = [
  { path: "/", label: "Home", page: "home" },
  { path: "/menu", label: "Menu", page: "menu" },
  { path: "/quote", label: "Quote", page: "quote" },
]

// The editor shows a page's preview: the site as it is, plus its hidden
// sections, marked, so they can be filled in before they go live.
const previewOf = (path: string) => `/admin/preview${path === "/" ? "" : path}`
const pageOfDoc = (doc: Document) => {
  // A page that's being replaced (the frame reloading) has no location.
  const pathname = doc.location?.pathname
  if (!pathname) return null
  const p = pathname.replace(/^\/admin\/preview/, "") || "/"
  const key = p.slice(1)
  return isCustomPage(key) ? key : (BUILT_IN.find((x) => x.path === p)?.page ?? null)
}
type Layouts = Partial<Record<LayoutPage, LayoutItem[]>>

type Drafts = Record<string, Record<string, unknown>>
type PickerState =
  | { mode: "replace"; key: string; path: string }
  | { mode: "add"; key: string; list: string; imageKey: string }

const PLUS_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
const svg = (size: number, body: string) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const UP_SVG = svg(15, '<path d="M12 19V5M5 12l7-7 7 7"/>')
const DOWN_SVG = svg(15, '<path d="M12 5v14M19 12l-7 7-7-7"/>')
const ADD_SVG = svg(15, '<path d="M12 5v14M5 12h14"/>')
const EYE_SVG = svg(15, '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')
const EYE_OFF_SVG = svg(
  15,
  '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
)
const TRASH_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>'

// The list item a photo mark belongs to: "items.3.image" → list "items", index 3.
function listOf(path: string) {
  const m = /^(.*)\.(\d+)\.[^.]+$/.exec(path)
  return m ? { list: m[1], index: Number(m[2]) } : null
}

// ---- Preview helpers: show a draft on the page before it's saved ------------
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function inlineHtml(node: RichNode): string {
  if (node.type === "hardBreak") return "<br>"
  if (node.type !== "text") return ""
  let out = escape(node.text ?? "")
  const color = node.marks?.find((m) => m.type === "textStyle")?.attrs.color
  if (color) out = `<span style="color:${escape(color)}">${out}</span>`
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") out = `<strong class="font-semibold${color ? "" : " text-ink"}">${out}</strong>`
    if (mark.type === "italic") out = `<em>${out}</em>`
    if (mark.type === "link")
      out = `<a href="${escape(mark.attrs.href)}" class="font-semibold text-teal-deep underline decoration-seafoam decoration-2 underline-offset-4">${out}</a>`
  }
  return out
}

function blockHtml(node: RichNode): string {
  const kids = node.content ?? []
  if (node.type === "paragraph") return kids.length ? `<p>${kids.map(inlineHtml).join("")}</p>` : ""
  if (node.type === "bulletList") return `<ul class="list-disc space-y-1.5 pl-5 marker:text-teal">${kids.map(blockHtml).join("")}</ul>`
  if (node.type === "orderedList") return `<ol class="list-decimal space-y-1.5 pl-5 marker:text-teal">${kids.map(blockHtml).join("")}</ol>`
  if (node.type === "listItem")
    return `<li>${kids.map((k) => (k.type === "paragraph" ? `<span>${(k.content ?? []).map(inlineHtml).join("")}</span>` : blockHtml(k))).join("")}</li>`
  return ""
}

const richHtml = (value: Rich) => toDoc(value).content.map(blockHtml).join("")

// ---- Sections on the page: order and hidden marks -------------------------

// A striped bar above each hidden section, with a button to show it.
function markHidden(doc: Document) {
  doc.querySelectorAll(".cms-hidden-bar").forEach((n) => n.remove())
  doc.querySelectorAll<HTMLElement>("[data-layout-item][data-layout-hidden]").forEach((slot) => {
    const bar = doc.createElement("div")
    bar.className = "cms-hidden-bar"
    bar.innerHTML =
      `${EYE_OFF_SVG}<span>Hidden from the site. Visitors don’t see this section.</span>` +
      `<button type="button" data-act="show" data-item="${escape(slot.dataset.layoutItem!)}">${EYE_SVG}Show it</button>`
    slot.prepend(bar)
  })
}

// Whether the page already shows the draft: same order, same hidden sections.
function layoutMatches(doc: Document, items: LayoutItem[]) {
  const ids = new Set(items.map((item) => item.id))
  const slots = [...doc.querySelectorAll<HTMLElement>("[data-layout-item]:not([data-layout-fixed])")].filter((slot) =>
    ids.has(slot.dataset.layoutItem!),
  )
  const present = new Set(slots.map((slot) => slot.dataset.layoutItem))
  const wanted = items.filter((item) => present.has(item.id))
  return wanted.every((item, i) => {
    const slot = slots[i]
    const marked = slot?.firstElementChild?.classList.contains("cms-hidden-bar") ?? false
    return slot?.dataset.layoutItem === item.id && Boolean(slot.dataset.layoutHidden) === Boolean(item.hidden) && marked === Boolean(item.hidden)
  })
}

// Puts the page's sections in the draft's order and marks the hidden ones.
// The sections sit side by side in one parent, between the fixed first and last.
function applyLayout(doc: Document, items: LayoutItem[]) {
  const slots = [...doc.querySelectorAll<HTMLElement>("[data-layout-item]:not([data-layout-fixed])")]
  const parent = slots[0]?.parentElement
  if (!parent) return
  const anchor = slots[slots.length - 1].nextSibling
  const byId = new Map(slots.map((slot) => [slot.dataset.layoutItem!, slot]))
  for (const item of items) {
    const slot = byId.get(item.id)
    if (!slot) continue
    if (item.hidden) slot.dataset.layoutHidden = "true"
    else delete slot.dataset.layoutHidden
    parent.insertBefore(slot, anchor)
  }
  markHidden(doc)
}

const EDITOR_CSS = `
[data-cms] { outline: 2px dashed transparent; outline-offset: 3px; }
[data-cms]:hover { outline-color: rgba(33,133,122,.75); cursor: text; }
[data-cms][data-cms-kind="image"]:hover, [data-cms][data-cms-kind="other"]:hover { cursor: pointer; }
[data-cms][data-cms-kind="image"]:hover { outline-offset: -4px; outline-style: solid; outline-width: 4px; }
[data-cms][contenteditable] { outline: 2px solid #21857a !important; background: rgba(227,246,244,.7); cursor: text; }
[data-cms-section].cms-hover { box-shadow: inset 0 0 0 1px rgba(33,133,122,.35); }
.cms-chip { position: fixed; z-index: 2147483646; display: none; align-items: center; gap: 2px; padding: 3px; border-radius: 10px;
  background: #0a6b60; box-shadow: 0 6px 20px -6px rgba(0,16,27,.35); font: 600 12px/1 var(--font-work-sans), system-ui, sans-serif; }
.cms-chip button { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 9px; border: 0; border-radius: 7px;
  background: transparent; color: #fff; font: inherit; cursor: pointer; white-space: nowrap; }
.cms-chip button:hover:not(:disabled) { background: rgba(255,255,255,.16); }
.cms-chip button:disabled { opacity: .35; cursor: default; }
.cms-chip .cms-chip-edit { display: block; max-width: 240px; overflow: hidden; text-overflow: ellipsis; line-height: 28px; }
.cms-chip .cms-chip-show { background: #dbbb49; color: #00101b; }
.cms-chip .cms-chip-show:hover:not(:disabled) { background: #e7cb62; }
.cms-chip i { width: 1px; height: 16px; margin: 0 3px; background: rgba(255,255,255,.28); }
@media (max-width: 640px) { .cms-chip .cms-label { display: none; } .cms-chip .cms-chip-edit { max-width: 120px; } }
[data-layout-hidden] > :not(.cms-hidden-bar) { opacity: .5; transition: opacity .15s; }
[data-layout-hidden] > :not(.cms-hidden-bar):hover { opacity: .92; }
.cms-hidden-bar { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px 12px; padding: 9px 16px;
  background: repeating-linear-gradient(-45deg, #f8f2df 0 10px, #f1e8cb 10px 20px); border-top: 2px dashed rgba(0,16,27,.3);
  font: 600 13px/1.3 var(--font-work-sans), system-ui, sans-serif; color: #00101b; text-align: center; }
.cms-hidden-bar button { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 999px;
  border: 2px solid #00101b; background: #fff; color: #00101b; font: inherit; cursor: pointer; box-shadow: 2px 2px 0 #00101b; }
.cms-hidden-bar button:hover { background: #e3f6f4; }
.cms-add { display: flex; align-items: center; justify-content: center; gap: 8px; color: #0a6b60; cursor: pointer;
  font: 600 14px/1.2 var(--font-work-sans), system-ui, sans-serif; }
.cms-add-tile { width: 100%; height: 100%; min-height: 150px; border: 2px dashed rgba(10,107,96,.55); border-radius: 16px;
  background: rgba(227,246,244,.55); transition: background-color .12s, border-color .12s; }
.cms-add-tile:hover { background: rgba(227,246,244,.95); border-color: #0a6b60; }
.cms-add-holder { list-style: none; }
.cms-add-overlay { position: absolute; right: 10px; bottom: 10px; z-index: 5; padding: 8px 12px; border-radius: 999px;
  background: #fff; border: 2px solid #00101b; box-shadow: 3px 3px 0 #00101b; }
.cms-add-overlay:hover { background: #e3f6f4; }
.cms-remove { position: absolute; top: 8px; right: 8px; z-index: 6; display: none; width: 34px; height: 34px; align-items: center;
  justify-content: center; border-radius: 9px; background: #fff; color: #b42318; border: 1px solid rgba(0,16,27,.15);
  box-shadow: 0 2px 8px rgba(0,16,27,.2); cursor: pointer; }
.cms-remove:hover { background: #fef3f2; }
[data-cms-kind="image"]:hover > .cms-remove { display: flex; }
.cms-colorbar { position: fixed; z-index: 2147483647; display: none; align-items: center; gap: 6px; padding: 6px 8px;
  background: #fff; border: 1px solid rgba(0,16,27,.15); border-radius: 12px; box-shadow: 0 10px 30px -10px rgba(0,16,27,.35);
  font: 600 12px/1 var(--font-work-sans), system-ui, sans-serif; color: #2c4954; }
.cms-colorbar > span:not(.cms-sep) { padding: 0 4px; }
.cms-swatch { width: 22px; height: 22px; padding: 0; border-radius: 999px; border: 2px solid rgba(0,16,27,.18); cursor: pointer; }
.cms-swatch:hover { transform: scale(1.12); }
.cms-swatch[data-color=""] { width: auto; height: 24px; padding: 0 8px; border-radius: 7px; background: #f0eee9; color: #2c4954; font: inherit; }
.cms-swatch.is-on { outline: 2px solid #21857a; outline-offset: 2px; }
.cms-custom { position: relative; width: 22px; height: 22px; border-radius: 999px; border: 2px solid rgba(0,16,27,.18); cursor: pointer;
  overflow: hidden; background: conic-gradient(#e5484d, #f5a524, #f2d13b, #6cbf6a, #2f6fd6, #8b5cf6, #e5484d); }
.cms-custom.is-on { outline: 2px solid #21857a; outline-offset: 2px; }
.cms-custom input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; }
.cms-hex { width: 74px; height: 24px; padding: 0 6px; border-radius: 7px; border: 1px solid rgba(0,16,27,.18);
  font: 500 12px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: #00101b; background: #fff; }
.cms-hex:focus { outline: 2px solid rgba(33,133,122,.4); border-color: #21857a; }
.cms-sep { width: 1px; height: 18px; background: rgba(0,16,27,.12); margin: 0 2px; }
`

// `made` lists the pages made in the editor, drafts included.
export function VisualEditor({ made }: { made: Pick<PageInfo, "key" | "name" | "status">[] }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const asked = useSearchParams().get("page")
  const tabs: Tab[] = [...BUILT_IN, ...made.map((p) => ({ path: `/${p.key}`, label: p.name, page: p.key, draft: p.status === "draft" }))]
  const [path, setPath] = useState(() => (tabs.some((p) => p.path === asked) ? asked! : "/"))
  const [device, setDevice] = useState<"desktop" | "phone">("desktop")
  const [drafts, setDrafts] = useState<Drafts>({})
  const [baseline, setBaseline] = useState<Record<string, string>>({})
  const [panel, setPanel] = useState<{ key: string; path?: string } | null>(null)
  const [panelVersion, setPanelVersion] = useState(0)
  const [picker, setPicker] = useState<PickerState | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  // Each page's order of sections and which are hidden: the draft, and as saved.
  const [layouts, setLayouts] = useState<Layouts>({})
  const [layoutBase, setLayoutBase] = useState<Partial<Record<LayoutPage, string>>>({})
  const [adding, setAdding] = useState<{ page: LayoutPage; after: string | null } | null>(null)
  const [busy, setBusy] = useState(false)

  // The latest drafts, for the listeners inside the frame.
  const draftsRef = useRef(drafts)
  useEffect(() => {
    draftsRef.current = drafts
  }, [drafts])
  const layoutsRef = useRef(layouts)
  useEffect(() => {
    layoutsRef.current = layouts
  }, [layouts])
  const loading = useRef(new Set<string>())
  const scrollTo = useRef<string | null>(null)
  const refreshChip = useRef<() => void>(() => {})

  const dirtyKeys = useMemo(
    () => Object.keys(drafts).filter((k) => baseline[k] !== undefined && JSON.stringify(drafts[k]) !== baseline[k]),
    [drafts, baseline],
  )
  const dirtyLayouts = useMemo(
    () => (Object.keys(layouts) as LayoutPage[]).filter((p) => layoutBase[p] !== undefined && JSON.stringify(layouts[p]) !== layoutBase[p]),
    [layouts, layoutBase],
  )
  const changes = dirtyKeys.length + dirtyLayouts.length
  const tab = tabs.find((p) => p.path === path)

  // What a key's fields are: a built-in section, or an added one (its type
  // comes from the draft, or from the page while the draft loads).
  const defOf = useCallback((key: string): SectionDef | null => {
    const draft = draftsRef.current[key]
    if (draft || !isBlockKey(key)) return defFor(key, draft)
    const type = frame.current?.contentDocument?.querySelector<HTMLElement>(`[data-cms-section="${key}"]`)?.dataset.cmsType
    return defFor(key, type ? { type } : null)
  }, [])

  // Changes a page's order or hidden sections, in the draft and on the page.
  const changeLayout = useCallback((page: LayoutPage, change: (items: LayoutItem[]) => LayoutItem[]) => {
    const items = layoutsRef.current[page]
    if (!items) return
    const next = change(items)
    layoutsRef.current = { ...layoutsRef.current, [page]: next }
    setLayouts((l) => ({ ...l, [page]: next }))
    setNotice(null)
    const doc = frame.current?.contentDocument
    if (doc && pageOfDoc(doc) === page) applyLayout(doc, next)
    refreshChip.current()
  }, [])

  const setItemHidden = useCallback(
    (page: LayoutPage, id: string, hidden: boolean) =>
      changeLayout(page, (items) => items.map((item) => (item.id === id ? (hidden ? { id, hidden: true } : { id }) : item))),
    [changeLayout],
  )

  const ensure = useCallback(async (key: string) => {
    if (draftsRef.current[key] || loading.current.has(key) || (!findSection(key) && !isBlockKey(key) && !isHeaderKey(key))) return
    loading.current.add(key)
    const result = await loadSection(key)
    loading.current.delete(key)
    if (!result.ok) return
    setDrafts((d) => (d[key] ? d : { ...d, [key]: result.data.value }))
    setBaseline((b) => (b[key] ? b : { ...b, [key]: JSON.stringify(result.data.value) }))
  }, [])

  // Puts a section's draft into the page: text, rich text and photos.
  const syncDom = useCallback((key: string, value: Record<string, unknown>) => {
    const doc = frame.current?.contentDocument
    const def = defFor(key, value)
    if (!doc || !def) return
    doc.querySelectorAll<HTMLElement>(`[data-cms^="${key}:"]`).forEach((el) => {
      if (el.isContentEditable) return
      const { path: p } = parseMark(el.dataset.cms!)
      const field = fieldAt(def.fields, p)
      const v = getAt(value, p)
      if (!field) return
      if (field.type === "text" || field.type === "rich") {
        const color = (value._colors as Record<string, string> | undefined)?.[p]
        el.style.color = color ? (colorValue(color) ?? "") : ""
      }
      if (field.type === "text") {
        if (typeof v === "string" && el.textContent !== v) el.textContent = v
      } else if (field.type === "rich") {
        el.innerHTML = richHtml((v as Rich) ?? "")
      } else if (field.type === "image") {
        const img = el.querySelector("img")
        const src = (v as ImageValue | undefined)?.src
        const url = src ? findPhoto(src) : null
        let target = img
        if (!target && url) {
          target = doc.createElement("img")
          target.alt = ""
          target.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover"
          el.querySelectorAll<HTMLElement>(":scope > div").forEach((placeholder) => (placeholder.style.display = "none"))
          el.appendChild(target)
        }
        if (target && url) {
          const at = (w: number) => url.replace(/\.(webp|png|jpe?g)$/i, `.w${w}.webp`)
          target.srcset = [640, 1200, 2048].map((w) => `${at(w)} ${w}w`).join(", ")
          target.src = at(1200)
          target.style.visibility = ""
        } else if (target) target.style.visibility = "hidden"
      }
    })
  }, [])

  const setField = useCallback(
    (key: string, p: string, v: unknown) => {
      setDrafts((d) => {
        if (!d[key]) return d
        const next = setAt(d[key], p, v)
        queueMicrotask(() => syncDom(key, next))
        return { ...d, [key]: next }
      })
      setNotice(null)
    },
    [syncDom],
  )

  // A whole line's color ("gold"), or null for the original.
  const updateColor = useCallback((key: string, p: string, color: string | null) => {
    setDrafts((d) => {
      if (!d[key]) return d
      const colors = { ...((d[key]._colors as Record<string, string> | undefined) ?? {}) }
      if (color) colors[p] = color
      else delete colors[p]
      return { ...d, [key]: { ...d[key], _colors: colors } }
    })
    setNotice(null)
  }, [])

  // Changes a list in a draft (adding or removing photos).
  const updateList = useCallback(
    (key: string, list: string, change: (items: Record<string, unknown>[]) => Record<string, unknown>[]) => {
      setDrafts((d) => {
        if (!d[key]) return d
        const next = setAt(d[key], list, change((getAt(d[key], list) as Record<string, unknown>[]) ?? []))
        queueMicrotask(() => syncDom(key, next))
        return { ...d, [key]: next }
      })
      setNotice(null)
    },
    [syncDom],
  )

  // "Add a photo" tiles and "remove" buttons on every photo list in the page.
  const decorate = useCallback(() => {
    const doc = frame.current?.contentDocument
    if (!doc) return
    doc.querySelectorAll(".cms-add, .cms-add-holder, .cms-remove").forEach((n) => n.remove())
    doc.querySelectorAll<HTMLElement>("[data-cms-list]").forEach((container) => {
      const { key, path: list } = parseMark(container.dataset.cmsList!)
      const def = defOf(key)
      const field = def ? fieldAt(def.fields, list) : null
      if (!field || field.type !== "list") return
      const imageField = field.item.find((f) => f.type === "image")
      if (!imageField) return
      const photos = [...container.querySelectorAll<HTMLElement>(`[data-cms^="${key}:${list}."]`)].filter(
        (el) => el.dataset.cmsKind === "image",
      )
      photos.forEach((el) => {
        const remove = doc.createElement("button")
        remove.type = "button"
        remove.className = "cms-remove"
        remove.title = "Remove this photo"
        remove.setAttribute("aria-label", "Remove this photo")
        remove.innerHTML = TRASH_SVG
        el.appendChild(remove)
      })
      if (field.max !== undefined && photos.length >= field.max) return
      const overlay = container.dataset.cmsListStyle === "overlay"
      const add = doc.createElement("button")
      add.type = "button"
      add.className = overlay ? "cms-add cms-add-overlay" : "cms-add cms-add-tile"
      add.dataset.key = key
      add.dataset.list = list
      add.dataset.imageKey = imageField.key
      add.innerHTML = `${PLUS_SVG}<span>${overlay && photos.length ? "Add a second photo" : "Add a photo"}</span>`
      if (container.dataset.cmsTileRatio) add.style.aspectRatio = container.dataset.cmsTileRatio
      if (container.tagName === "UL") {
        const holder = doc.createElement("li")
        holder.className = "cms-add-holder"
        holder.appendChild(add)
        container.appendChild(holder)
      } else container.appendChild(add)
    })
  }, [defOf])

  // The top-level child of a list that holds a photo (the photo itself, or its <li>).
  const unitOf = (container: HTMLElement, el: HTMLElement) => {
    let unit = el
    while (unit.parentElement && unit.parentElement !== container) unit = unit.parentElement
    return unit
  }

  const insertPhoto = useCallback(
    (key: string, list: string, index: number, src: string) => {
      const doc = frame.current?.contentDocument
      const container = doc?.querySelector<HTMLElement>(`[data-cms-list="${key}:${list}"]`)
      if (!doc || !container) return
      const units = [...container.children].filter(
        (c) => !c.classList.contains("cms-add") && !c.classList.contains("cms-add-holder"),
      ) as HTMLElement[]
      let unit: HTMLElement
      if (units[0]) {
        unit = units[0].cloneNode(true) as HTMLElement
        unit.querySelectorAll(".cms-remove").forEach((n) => n.remove())
        const marks = [unit, ...unit.querySelectorAll<HTMLElement>("[data-cms]")].filter((n) => n.dataset.cms)
        for (const n of marks) {
          const { path: p } = parseMark(n.dataset.cms!)
          const tail = p.slice(list.length).replace(/^\.\d+/, "")
          n.dataset.cms = `${key}:${list}.${index}${tail}`
          if (n.dataset.cmsKind === "text") n.textContent = ""
          n.classList.remove("border-l-2")
        }
        // A new gallery photo starts small.
        ;[...unit.classList].filter((c) => /(^|:)(col|row)-span-/.test(c)).forEach((c) => unit.classList.remove(c))
      } else {
        unit = doc.createElement("div")
        unit.className = "relative overflow-hidden rounded-2xl border-2 border-ink"
        unit.dataset.cms = `${key}:${list}.${index}.image`
        unit.dataset.cmsKind = "image"
      }
      container.insertBefore(unit, container.querySelector(".cms-add, .cms-add-holder"))
      // A package's second photo sits beside the first.
      if (container.dataset.cmsListStyle === "overlay" && units.length === 1) {
        container.classList.add("grid-cols-2")
        const photo = unit.dataset.cmsKind === "image" ? unit : unit.querySelector<HTMLElement>('[data-cms-kind="image"]')
        photo?.classList.add("border-l-2", "border-ink")
      }
      const photo = unit.dataset.cmsKind === "image" ? unit : unit.querySelector<HTMLElement>('[data-cms-kind="image"]')
      const img = photo?.querySelector("img")
      const url = findPhoto(src)
      if (img && url) {
        img.srcset = ""
        img.src = url.replace(/\.(webp|png|jpe?g)$/i, ".w1200.webp")
      }
      decorate()
    },
    [decorate],
  )

  const removePhoto = useCallback(
    (el: HTMLElement) => {
      const doc = frame.current?.contentDocument
      const { key, path: p } = parseMark(el.dataset.cms!)
      const at = listOf(p)
      const container = el.closest<HTMLElement>("[data-cms-list]")
      if (!doc || !at || !container) return
      if (!window.confirm("Remove this photo? It goes when you press Save.")) return
      updateList(key, at.list, (items) => items.filter((_, i) => i !== at.index))
      setDrafts((d) => {
        const colors = d[key]?._colors as Record<string, string> | undefined
        if (!colors) return d
        const moved: Record<string, string> = {}
        for (const [path, color] of Object.entries(colors)) {
          const m = new RegExp(`^${at.list.replace(/\./g, "\\.")}\\.(\\d+)(\\..*)?$`).exec(path)
          if (!m) moved[path] = color
          else if (Number(m[1]) < at.index) moved[path] = color
          else if (Number(m[1]) > at.index) moved[`${at.list}.${Number(m[1]) - 1}${m[2] ?? ""}`] = color
        }
        return { ...d, [key]: { ...d[key], _colors: moved } }
      })
      unitOf(container, el).remove()
      // The photos after it move up one place.
      const prefix = `${key}:${at.list}.`
      doc.querySelectorAll<HTMLElement>(`[data-cms^="${prefix}"]`).forEach((n) => {
        const m = /^(\d+)(\..*)?$/.exec(n.dataset.cms!.slice(prefix.length))
        if (m && Number(m[1]) > at.index) n.dataset.cms = `${prefix}${Number(m[1]) - 1}${m[2] ?? ""}`
      })
      if (container.classList.contains("grid-cols-2")) {
        container.classList.remove("grid-cols-2")
        container.querySelector<HTMLElement>('[data-cms-kind="image"]')?.classList.remove("border-l-2")
      }
      decorate()
    },
    [decorate, updateList],
  )

  // Wire up the page inside the frame each time it loads.
  useEffect(() => {
    const doc = frame.current?.contentDocument
    if (!loadedAt || !doc?.body) return

    const style = doc.createElement("style")
    style.textContent = EDITOR_CSS
    doc.head.appendChild(style)
    const chip = doc.createElement("div")
    chip.className = "cms-chip"
    const bar = doc.createElement("div")
    bar.className = "cms-colorbar"
    bar.innerHTML =
      `<span>Color</span><button type="button" class="cms-swatch" data-color="">Default</button>` +
      PALETTE.map(
        (c) => `<button type="button" class="cms-swatch" data-color="${c.key}" title="${c.label}" aria-label="${c.label}" style="background:${c.hex}"></button>`,
      ).join("") +
      `<span class="cms-sep"></span><label class="cms-custom" title="Any color"><input type="color" value="#e85d75" aria-label="Any color"></label>` +
      `<input class="cms-hex" placeholder="#hex" maxlength="9" aria-label="Color code">`
    const customLabel = bar.querySelector<HTMLLabelElement>(".cms-custom")!
    const customInput = bar.querySelector<HTMLInputElement>(".cms-custom input")!
    const hexInput = bar.querySelector<HTMLInputElement>(".cms-hex")!
    let barTarget: { el: HTMLElement; key: string; path: string } | null = null
    const placeBar = () => {
      if (!barTarget) return
      const r = barTarget.el.getBoundingClientRect()
      const h = bar.offsetHeight || 36
      const w = bar.offsetWidth || 320
      let top = r.top - h - 10
      if (top < 84) top = r.bottom + 10
      bar.style.top = `${top}px`
      bar.style.left = `${Math.min(Math.max(8, r.left), doc.documentElement.clientWidth - w - 8)}px`
    }
    const markSwatch = (color: string) => {
      const custom = Boolean(color) && !paletteHex(color)
      bar.querySelectorAll<HTMLElement>(".cms-swatch").forEach((b) => b.classList.toggle("is-on", !custom && (b.dataset.color ?? "") === color))
      customLabel.classList.toggle("is-on", custom)
      customLabel.style.background = custom ? color : ""
      if (custom) customInput.value = normalizeHex(color) ?? customInput.value
    }
    // Any color: the picker (live while dragging) or a typed hex code.
    const applyColor = (color: string | null) => {
      if (!barTarget) return
      updateColor(barTarget.key, barTarget.path, color)
      barTarget.el.style.color = color ? (colorValue(color) ?? "") : ""
      markSwatch(color ?? "")
    }
    customInput.addEventListener("input", () => applyColor(customInput.value.toLowerCase()))
    customInput.addEventListener("change", () => barTarget?.el.focus())
    hexInput.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter") return
      ev.preventDefault()
      const hex = normalizeHex(hexInput.value)
      if (hex) {
        applyColor(hex)
        hexInput.value = ""
        barTarget?.el.focus()
      }
    })
    // Leaving the bar for anywhere but the line being edited ends the editing.
    bar.addEventListener("focusout", (ev) => {
      const next = ev.relatedTarget as Node | null
      if (barTarget && next !== barTarget.el && !bar.contains(next)) barTarget.el.blur()
    })
    const showBar = (el: HTMLElement, key: string, path: string) => {
      barTarget = { el, key, path }
      bar.style.display = "flex"
      markSwatch((draftsRef.current[key]?._colors as Record<string, string> | undefined)?.[path] ?? "")
      placeBar()
    }
    const hideBar = () => {
      barTarget = null
      bar.style.display = "none"
    }

    // React hydrates the page in pieces, in document order. Changing a part it
    // hasn't reached yet makes it throw that part away and draw it again,
    // losing every mark and button added. So wait until every editable element
    // and the end of the footer carry React's __reactFiber keys.
    let cancelled = false
    let ready = false
    const owned = (el: Element | null | undefined) => Boolean(el && Object.keys(el).some((k) => k.startsWith("__reactFiber")))
    const hydrated = () => {
      const marks = [...doc.querySelectorAll("[data-cms-section], [data-layout-item], [data-cms]")]
      if (!marks.length || !marks.every(owned)) return false
      const footer = doc.querySelector("footer")
      const inside = footer?.getElementsByTagName("*")
      return !footer || owned(inside?.length ? inside[inside.length - 1] : footer)
    }
    // Labels, buttons, drafts and the section order: everything the editor adds
    // to the page. Safe to run again.
    const prepare = () => {
      // The page's own color rules are replaced by the draft inside the editor.
      doc.querySelectorAll<HTMLStyleElement>("style[data-cms-colors]").forEach((s) => (s.media = "not all"))
      // Label every editable element with its kind, and load its section.
      const keys = new Set<string>()
      doc.querySelectorAll<HTMLElement>("[data-cms]").forEach((el) => {
        const { key, path: p } = parseMark(el.dataset.cms!)
        const def = defOf(key)
        const field = def ? fieldAt(def.fields, p) : null
        el.dataset.cmsKind =
          field?.type === "text" || field?.type === "rich" ? "text" : field?.type === "image" ? "image" : "other"
        keys.add(key)
      })
      doc.querySelectorAll<HTMLElement>("[data-cms-section]").forEach((el) => keys.add(el.dataset.cmsSection!))
      keys.forEach((key) => {
        if (draftsRef.current[key]) syncDom(key, draftsRef.current[key])
        else ensure(key)
      })
      decorate()
      // The page's sections: the draft order if there is one, else as saved.
      const page = pageOfDoc(doc)
      if (page && layoutsRef.current[page]) applyLayout(doc, layoutsRef.current[page]!)
      else markHidden(doc)
    }
    const start = () => {
      if (cancelled) return
      ready = true
      doc.body.appendChild(chip)
      doc.body.appendChild(bar)
      prepare()
      const page = pageOfDoc(doc)
      if (page && !layoutsRef.current[page]) {
        loadLayout(page).then((result) => {
          if (!result.ok || layoutsRef.current[page]) return
          layoutsRef.current = { ...layoutsRef.current, [page]: result.data.items }
          setLayouts((l) => (l[page] ? l : { ...l, [page]: result.data.items }))
          setLayoutBase((b) => (b[page] ? b : { ...b, [page]: JSON.stringify(result.data.items) }))
        })
      }
      // A section just added: bring it into view.
      const target = scrollTo.current && doc.querySelector(`[data-layout-item="${scrollTo.current}"] > :not(.cms-hidden-bar)`)
      scrollTo.current = null
      if (target) doc.defaultView?.scrollBy({ top: target.getBoundingClientRect().top - 140, behavior: "instant" })
    }
    let tries = 0
    const wait = () => {
      if (cancelled) return
      if (hydrated() || tries++ > 200) start()
      else setTimeout(wait, 50)
    }
    wait()

    // If React draws part of the page again anyway (it replaces the elements,
    // dropping what the editor added), put the editor's things back.
    const heal = () => {
      if (cancelled || !ready || !doc.defaultView) return
      if (!style.isConnected) doc.head.appendChild(style)
      if (!chip.isConnected) doc.body.appendChild(chip)
      if (!bar.isConnected) doc.body.appendChild(bar)
      const page = pageOfDoc(doc)
      const items = page ? layoutsRef.current[page] : undefined
      if (doc.querySelector("[data-cms]:not([data-cms-kind])")) prepare()
      else if (items && !layoutMatches(doc, items)) applyLayout(doc, items)
    }
    const healer = setInterval(heal, 700)

    let hovered: HTMLElement | null = null
    // Edit, then (for sections that can move) up, down, hide or show, and add below.
    const renderChip = (section: HTMLElement) => {
      const key = section.dataset.cmsSection!
      const name = defOf(key)?.title ?? "this part"
      const page = pageOfDoc(doc)
      const slot = section.closest<HTMLElement>("[data-layout-item]")
      const id = slot?.dataset.layoutItem ?? ""
      const fixed = slot?.dataset.layoutFixed
      const items = page ? layoutsRef.current[page] : undefined
      const index = id && items ? items.findIndex((item) => item.id === id) : -1
      const itemName = escape(ITEM_LABELS[id] ?? (id === key || !id ? name : (findSection(id)?.title ?? name)))
      let html = `<button type="button" class="cms-chip-edit" data-act="edit" data-key="${escape(key)}">Edit “${escape(name)}”</button>`
      if (items && index >= 0 && !fixed) {
        const hidden = Boolean(items[index].hidden)
        html +=
          `<i></i><button type="button" data-act="up" data-item="${id}" title="Move “${itemName}” up" aria-label="Move up"${index === 0 ? " disabled" : ""}>${UP_SVG}</button>` +
          `<button type="button" data-act="down" data-item="${id}" title="Move “${itemName}” down" aria-label="Move down"${index === items.length - 1 ? " disabled" : ""}>${DOWN_SVG}</button>` +
          (hidden
            ? `<button type="button" class="cms-chip-show" data-act="show" data-item="${id}" title="Show “${itemName}” on the site">${EYE_SVG}<span class="cms-label">Show</span></button>`
            : `<button type="button" data-act="hide" data-item="${id}" title="Hide “${itemName}” from the site">${EYE_OFF_SVG}<span class="cms-label">Hide</span></button>`)
      }
      if (items && (fixed === "top" || (index >= 0 && !fixed))) {
        html += `<i></i><button type="button" data-act="add" data-item="${id}" title="Add a new section below “${itemName}”">${ADD_SVG}<span class="cms-label">Add section</span></button>`
      }
      chip.innerHTML = html
    }
    refreshChip.current = () => {
      if (!hovered) return
      renderChip(hovered)
      placeChip()
    }
    const placeChip = () => {
      placeBar()
      if (!hovered) return
      const r = hovered.getBoundingClientRect()
      // Below the site's sticky header (76px), so the label never hides under it.
      chip.style.top = `${Math.max(84, r.top + 8)}px`
      chip.style.left = `${Math.max(8, r.left + 8)}px`
    }
    const onOver = (e: MouseEvent) => {
      if (!ready) return
      const section = (e.target as Element).closest<HTMLElement>("[data-cms-section]")
      if (section === hovered || (e.target as Element).closest(".cms-chip")) return
      hovered?.classList.remove("cms-hover")
      hovered = section
      if (!section) return void (chip.style.display = "none")
      section.classList.add("cms-hover")
      renderChip(section)
      chip.style.display = "flex"
      placeChip()
    }

    // Moving a section keeps it in view, under the toolbar.
    const moveItem = (page: LayoutPage, id: string, dir: -1 | 1) => {
      changeLayout(page, (items) => {
        const i = items.findIndex((item) => item.id === id)
        const j = i + dir
        if (i < 0 || j < 0 || j >= items.length) return items
        const next = [...items]
        ;[next[i], next[j]] = [next[j], next[i]]
        return next
      })
      const moved = doc.querySelector(`[data-layout-item="${id}"] > :not(.cms-hidden-bar)`)
      if (moved) doc.defaultView?.scrollBy({ top: moved.getBoundingClientRect().top - 140, behavior: "instant" })
      refreshChip.current()
    }

    const startInline = (el: HTMLElement, key: string, p: string, multiline: boolean, x: number, y: number) => {
      if (el.isContentEditable) return
      const original = el.textContent ?? ""
      el.setAttribute("contenteditable", "plaintext-only")
      el.focus()
      showBar(el, key, p)
      const range = doc.caretRangeFromPoint?.(x, y)
      if (range) {
        const sel = doc.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
      }
      const onInput = () => setField(key, p, el.textContent ?? "")
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Enter" && !multiline) {
          ev.preventDefault()
          el.blur()
        }
        if (ev.key === "Escape") {
          el.textContent = original
          setField(key, p, original)
          el.blur()
        }
      }
      const onBlur = (ev: FocusEvent) => {
        if (ev.relatedTarget && bar.contains(ev.relatedTarget as Node)) return
        hideBar()
        el.removeAttribute("contenteditable")
        el.removeEventListener("input", onInput)
        el.removeEventListener("keydown", onKey)
        el.removeEventListener("blur", onBlur)
      }
      el.addEventListener("input", onInput)
      el.addEventListener("keydown", onKey)
      el.addEventListener("blur", onBlur)
    }

    const onClick = (e: MouseEvent) => {
      const target = e.target as Element
      if (!ready) {
        if (target.closest("a, button")) e.preventDefault()
        return
      }
      // The section toolbar and the "Show it" bars.
      const act = target.closest<HTMLElement>(".cms-chip [data-act], .cms-hidden-bar [data-act]")
      if (act || target.closest(".cms-chip")) {
        e.preventDefault()
        e.stopPropagation()
        const page = pageOfDoc(doc)
        const item = act?.dataset.item ?? ""
        if (!act || (act as HTMLButtonElement).disabled) return
        if (act.dataset.act === "edit") setPanel({ key: act.dataset.key! })
        else if (act.dataset.act === "add" && page) setAdding({ page, after: item || null })
        else if (!page || !item) return
        else if (act.dataset.act === "up" || act.dataset.act === "down") moveItem(page, item, act.dataset.act === "up" ? -1 : 1)
        else if (act.dataset.act === "hide" || act.dataset.act === "show") setItemHidden(page, item, act.dataset.act === "hide")
        return
      }
      const swatch = target.closest<HTMLElement>(".cms-swatch")
      if (swatch) {
        e.preventDefault()
        e.stopPropagation()
        applyColor(swatch.dataset.color || null)
        return
      }
      const addHit = target.closest<HTMLElement>(".cms-add")
      if (addHit) {
        e.preventDefault()
        e.stopPropagation()
        setPicker({ mode: "add", key: addHit.dataset.key!, list: addHit.dataset.list!, imageKey: addHit.dataset.imageKey! })
        return
      }
      const removeHit = target.closest<HTMLElement>(".cms-remove")
      if (removeHit) {
        e.preventDefault()
        e.stopPropagation()
        removePhoto(removeHit.parentElement as HTMLElement)
        return
      }
      const el = target.closest<HTMLElement>("[data-cms]")
      // Links and buttons don't navigate while editing.
      if (target.closest("a, button") && !el?.isContentEditable) e.preventDefault()
      if (!el) {
        const section = target.closest<HTMLElement>("[data-cms-section]")
        if (section && !target.closest("summary, iframe")) setPanel({ key: section.dataset.cmsSection! })
        return
      }
      const { key, path: p } = parseMark(el.dataset.cms!)
      const def = defOf(key)
      const field = def ? fieldAt(def.fields, p) : null
      if (!field) return
      e.preventDefault()
      e.stopPropagation()
      if (field.type === "text") startInline(el, key, p, Boolean(field.multiline), e.clientX, e.clientY)
      else if (field.type === "image") setPicker({ mode: "replace", key, path: p })
      else setPanel({ key, path: p })
    }

    const onSubmit = (e: Event) => e.preventDefault()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element
      if (t.closest(".cms-colorbar") && !t.closest("input, label")) e.preventDefault()
    }
    const onScroll = () => placeChip()
    doc.addEventListener("mouseover", onOver, true)
    doc.addEventListener("click", onClick, true)
    doc.addEventListener("submit", onSubmit, true)
    doc.addEventListener("scroll", onScroll, true)
    doc.addEventListener("mousedown", onDown, true)
    return () => {
      doc.removeEventListener("mouseover", onOver, true)
      doc.removeEventListener("click", onClick, true)
      doc.removeEventListener("submit", onSubmit, true)
      doc.removeEventListener("scroll", onScroll, true)
      doc.removeEventListener("mousedown", onDown, true)
      clearInterval(healer)
      bar.remove()
      cancelled = true
      style.remove()
      chip.remove()
      refreshChip.current = () => {}
    }
  }, [loadedAt, ensure, setField, syncDom, decorate, removePhoto, updateColor, defOf, changeLayout, setItemHidden])

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (changes) e.preventDefault()
    }
    window.addEventListener("beforeunload", onLeave)
    return () => window.removeEventListener("beforeunload", onLeave)
  }, [changes])

  const reload = () => frame.current?.contentWindow?.location.reload()

  const saveAll = async () => {
    setSaving(true)
    setNotice(null)
    for (const key of dirtyKeys) {
      const json = JSON.stringify(drafts[key])
      const result = await saveSection(key, json)
      if (!result.ok) {
        setSaving(false)
        setNotice({ kind: "error", text: result.error })
        return
      }
      setBaseline((b) => ({ ...b, [key]: json }))
    }
    // Then the order and what's shown, so a section goes live with its text.
    for (const page of dirtyLayouts) {
      const result = await saveLayout(page, layouts[page]!)
      if (!result.ok) {
        setSaving(false)
        setNotice({ kind: "error", text: result.error })
        return
      }
      layoutsRef.current = { ...layoutsRef.current, [page]: result.data.items }
      setLayouts((l) => ({ ...l, [page]: result.data.items }))
      setLayoutBase((b) => ({ ...b, [page]: JSON.stringify(result.data.items) }))
    }
    setSaving(false)
    setNotice({ kind: "ok", text: tab?.draft ? "Saved. The page is still a draft." : "Saved. It’s on the site now." })
    reload()
  }

  const discard = () => {
    if (!window.confirm("Throw away the changes you haven’t saved?")) return
    setDrafts((d) => Object.fromEntries(Object.keys(d).map((k) => [k, JSON.parse(baseline[k])])))
    const saved: Layouts = Object.fromEntries(Object.entries(layoutBase).map(([page, json]) => [page, JSON.parse(json!)]))
    layoutsRef.current = saved
    setLayouts(saved)
    setPanelVersion((v) => v + 1)
    setNotice(null)
    reload()
  }

  // A new section from a template goes in right below the chosen one and opens
  // for editing. It's hidden until it's switched on and saved, except on a page
  // that is itself still a draft.
  const addSection = async (type: BlockTypeKey) => {
    if (!adding) return
    const { page, after } = adding
    setBusy(true)
    const result = await createBlock(page, type, after)
    setBusy(false)
    setAdding(null)
    if (!result.ok) return setNotice({ kind: "error", text: result.error })
    const { id, items: stored } = result.data
    const current = layoutsRef.current[page]
    let next = stored
    if (current) {
      const rest = current.filter((item) => item.id !== id)
      const at = after === layoutOf(page).top ? 0 : after ? rest.findIndex((item) => item.id === after) + 1 : rest.length
      const added = stored.find((item) => item.id === id) ?? { id, hidden: true }
      next = [...rest.slice(0, Math.max(0, at)), added, ...rest.slice(Math.max(0, at))]
    }
    layoutsRef.current = { ...layoutsRef.current, [page]: next }
    setLayouts((l) => ({ ...l, [page]: next }))
    setLayoutBase((b) => ({ ...b, [page]: JSON.stringify(stored) }))
    scrollTo.current = id
    setPanel({ key: id })
    ensure(id)
    reload()
  }

  const removeBlock = async (id: string) => {
    if (!window.confirm("Delete this section? Its text and photo choices go with it. This can’t be undone.")) return
    setBusy(true)
    const result = await deleteBlock(id)
    setBusy(false)
    if (!result.ok) return setNotice({ kind: "error", text: result.error })
    const without = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== id))
    const strip = (items: LayoutItem[]) => items.filter((item) => item.id !== id)
    setDrafts(without)
    setBaseline(without)
    const next: Layouts = Object.fromEntries(Object.entries(layoutsRef.current).map(([page, items]) => [page, strip(items!)]))
    layoutsRef.current = next
    setLayouts(next)
    setLayoutBase((b) => Object.fromEntries(Object.entries(b).map(([page, json]) => [page, JSON.stringify(strip(JSON.parse(json!)))])))
    setPanel(null)
    setNotice({ kind: "ok", text: "Section deleted." })
    reload()
  }

  const switchPage = (next: string) => {
    if (next === path) return
    setPanel(null)
    setPath(next)
  }

  const pageKey = tab?.page ?? "home"
  const panelDef = panel ? defFor(panel.key, drafts[panel.key]) : null
  const panelField: Field | null = panel?.path && panelDef ? fieldAt(panelDef.fields, panel.path) : null
  const panelDraft = panel ? drafts[panel.key] : undefined
  // The movable section the panel's part belongs to, for Show/Hide.
  const panelItem = panel ? layoutItemOf(pageKey, panel.key) : null
  const panelLayout = panelItem ? layouts[pageKey]?.find((item) => item.id === panelItem) : undefined
  const panelItemName = panelItem ? (ITEM_LABELS[panelItem] ?? (panelItem === panel?.key ? panelDef?.title : findSection(panelItem)?.title) ?? "") : ""
  const pickerValue =
    picker?.mode === "replace" ? (getAt(drafts[picker.key], picker.path) as ImageValue | undefined) : undefined

  return (
    <div className="flex h-screen flex-col bg-[#e9e7e1]">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-ink/10 bg-white px-3 sm:px-4">
        <Link
          href="/admin"
          onClick={(e) => {
            if (changes && !window.confirm("You have changes that aren’t saved. Leave anyway?")) e.preventDefault()
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-teal-deep hover:bg-mint"
        >
          <span aria-hidden>←</span> Editor
        </Link>
        <span className="h-6 w-px bg-ink/10" aria-hidden />
        <div className="inline-flex rounded-lg bg-[#f0eee9] p-1 text-sm font-medium" role="tablist" aria-label="Page">
          {BUILT_IN.map((p) => (
            <button
              key={p.path}
              type="button"
              role="tab"
              aria-selected={path === p.path}
              onClick={() => switchPage(p.path)}
              className={cn("rounded-md px-3 py-1 transition-colors", path === p.path ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink")}
            >
              {p.label}
            </button>
          ))}
        </div>
        {made.length > 0 && (
          <select
            value={isCustomPage(tab?.page) ? path : ""}
            onChange={(e) => switchPage(e.target.value)}
            aria-label="Your pages"
            className={cn(
              "h-9 max-w-44 min-w-0 rounded-lg border bg-white px-2.5 text-sm font-medium outline-none focus-visible:border-teal focus-visible:ring-3 focus-visible:ring-teal/20",
              isCustomPage(tab?.page) ? "border-teal text-ink" : "border-ink/15 text-slate",
            )}
          >
            <option value="" disabled hidden>
              Your pages
            </option>
            {tabs.slice(BUILT_IN.length).map((p) => (
              <option key={p.path} value={p.path}>
                {p.label}
                {p.draft ? " (draft)" : ""}
              </option>
            ))}
          </select>
        )}
        {tab?.draft && (
          <Link
            href={`/admin/pages/${tab.page}`}
            onClick={(e) => {
              if (changes && !window.confirm("You have changes that aren’t saved. Leave anyway?")) e.preventDefault()
            }}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#fdf7e1] px-3 text-sm font-medium text-[#7a5c07] ring-1 ring-[#ecd58c] hover:bg-[#faf0cc] sm:inline-flex"
          >
            Draft. <span className="underline underline-offset-2">Publish it</span>
          </Link>
        )}
        <p className="ml-2 hidden min-w-0 flex-1 items-center gap-2 text-sm text-slate xl:flex">
          <MousePointerClickIcon className="size-4 shrink-0 text-teal" aria-hidden />
          <span className="truncate">Click text or a photo to change it. Point at a section to move, hide or add one.</span>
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
                title={label}
                className={cn("inline-flex size-8 items-center justify-center rounded-md", device === d ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink")}
              >
                <Icon className="size-4" aria-hidden />
                <span className="sr-only">{label}</span>
              </button>
            ))}
          </div>
          <span className="hidden text-sm whitespace-nowrap md:inline" role="status" aria-live="polite">
            {saving || busy ? (
              <span className="inline-flex items-center gap-2 text-slate">
                <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> {busy ? "Working…" : "Saving…"}
              </span>
            ) : notice?.kind === "error" ? (
              <span className="text-[#b42318]">{notice.text}</span>
            ) : notice?.kind === "ok" && !changes ? (
              <span className="inline-flex items-center gap-1.5 text-teal-deep">
                <CheckCircle2Icon className="size-4" aria-hidden /> {notice.text}
              </span>
            ) : changes ? (
              <span className="font-medium text-ink">
                {changes} unsaved change{changes === 1 ? "" : "s"}
              </span>
            ) : null}
          </span>
          {changes > 0 && (
            <button type="button" onClick={discard} disabled={saving || busy} className={cn(btn.base, btn.secondary, "h-9 whitespace-nowrap")}>
              Discard
            </button>
          )}
          <button type="button" onClick={saveAll} disabled={!changes || saving || busy} className={cn(btn.base, btn.primary, "h-9 whitespace-nowrap")}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* The page */}
        <div className="flex min-w-0 flex-1 justify-center overflow-hidden p-0 sm:p-4">
          <iframe
            ref={frame}
            key={path}
            src={previewOf(path)}
            title="The site, ready to edit"
            onLoad={() => setLoadedAt(Date.now())}
            className={cn(
              "h-full bg-white transition-[width] duration-300",
              device === "phone" ? "w-[390px] rounded-[1.75rem] border-[10px] border-ink shadow-2xl" : "w-full sm:rounded-lg sm:shadow-sm",
            )}
          />
        </div>

        {/* Side panel: rich text, lists and everything else in a part */}
        {panel && (panelDef || isBlockKey(panel.key)) && (
          <aside className="flex w-full max-w-[26rem] shrink-0 flex-col border-l border-ink/10 bg-white">
            <div className="flex items-start justify-between gap-3 border-b border-ink/10 px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate">{panelField ? panelDef?.title : "Editing"}</p>
                <h2 className="truncate font-heading text-[1.0625rem] font-semibold text-ink">
                  {panelField ? panelField.label : (panelDef?.title ?? "New section")}
                </h2>
              </div>
              <button type="button" onClick={() => setPanel(null)} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#f0eee9]" aria-label="Close the panel">
                <XIcon className="size-5" />
              </button>
            </div>
            <LinkOptions value={linkOptions(made, pageKey)}>
              <div key={`${panel.key}:${panel.path ?? ""}:${panelVersion}`} className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
                {panelItem && panelLayout?.hidden && (
                  <div className="rounded-xl border border-[#ecd58c] bg-[#fdf7e1] p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <EyeOffIcon className="size-4 text-[#8a6a0c]" aria-hidden /> Hidden from the site
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate">
                      {isBlockKey(panel.key)
                        ? tab?.draft
                          ? "Press Show it, then Save, to bring it back."
                          : "Fill it in on the page or here. Press Show it, then Save, and it goes live."
                        : `Visitors don’t see “${panelItemName}”. Press Show it, then Save, to bring it back.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setItemHidden(pageKey, panelItem, false)}
                      className={cn(btn.base, btn.primary, "mt-3 h-9")}
                    >
                      <EyeIcon className="size-4" aria-hidden /> Show it
                    </button>
                  </div>
                )}
                {!panelDraft || !panelDef ? (
                  <p className="flex items-center gap-2 text-sm text-slate">
                    <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Loading…
                  </p>
                ) : panelField && panel.path ? (
                  <>
                    <FieldControl field={panelField} value={getAt(panelDraft, panel.path)} onChange={(v) => setField(panel.key, panel.path!, v)} />
                    <button type="button" onClick={() => setPanel({ key: panel.key })} className="text-sm font-medium text-teal-deep hover:underline">
                      Show everything in “{panelDef.title}”
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed text-slate">{panelDef.description}</p>
                    {panelDef.fields.map((f) => (
                      <FieldControl key={f.key} field={f} value={panelDraft[f.key]} onChange={(v) => setField(panel.key, f.key, v)} />
                    ))}
                    <p className="rounded-lg bg-[#f0eee9] px-3.5 py-2.5 text-xs leading-relaxed text-slate">
                      Text and photos update on the page as you type. Added, removed or moved items show after you save.
                    </p>
                    {(panelItem && panelLayout && !panelLayout.hidden) || isBlockKey(panel.key) ? (
                      <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-5">
                        {panelItem && panelLayout && !panelLayout.hidden && (
                          <button type="button" onClick={() => setItemHidden(pageKey, panelItem, true)} className={cn(btn.base, btn.secondary, "h-9")}>
                            <EyeOffIcon className="size-4" aria-hidden /> Hide from the site
                          </button>
                        )}
                        {isBlockKey(panel.key) && (
                          <button type="button" onClick={() => removeBlock(panel.key)} disabled={busy} className={cn(btn.base, btn.danger, "h-9")}>
                            <Trash2Icon className="size-4" aria-hidden /> Delete section
                          </button>
                        )}
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </LinkOptions>
          </aside>
        )}
      </div>

      <PhotoPicker
        open={Boolean(picker)}
        current={pickerValue?.src ?? ""}
        onClose={() => setPicker(null)}
        onPick={(p) => {
          if (picker?.mode === "replace") {
            setField(picker.key, picker.path, { src: p.src, alt: pickerValue?.alt || p.alt || "" })
          } else if (picker?.mode === "add" && drafts[picker.key]) {
            const listField = fieldAt(defFor(picker.key, drafts[picker.key])?.fields ?? [], picker.list)
            const items = (getAt(drafts[picker.key], picker.list) as Record<string, unknown>[] | undefined) ?? []
            if (listField?.type === "list") {
              const item: Record<string, unknown> = Object.fromEntries(listField.item.map((f) => [f.key, emptyValue(f)]))
              item[picker.imageKey] = { src: p.src, alt: p.alt ?? "" }
              updateList(picker.key, picker.list, (current) => [...current, item])
              insertPhoto(picker.key, picker.list, items.length, p.src)
            }
          }
          setPicker(null)
        }}
      />

      <SectionTypes open={Boolean(adding)} busy={busy} draft={tab?.draft} onClose={() => setAdding(null)} onPick={addSection} />
    </div>
  )
}
