// Every save goes through here on the server: the editor can only store what
// the section's fields describe, in the right shape, with safe links.
import type { Field, RichDoc, RichMark, RichNode, TableValue } from "@/cms/types"
import { builtInPhotos } from "@/lib/assets"
import { normalizeHex, paletteHex } from "@/cms/palette"
import { isBackground } from "@/cms/surface"
import { fieldAt } from "@/cms/visual"
import { tooMuch } from "@/cms/own-code"
import { slugify } from "@/cms/paths"
import { DEFAULT_LINK, NO_LINK, isLinkTarget } from "@/cms/links"

const MAX_TEXT = 600
const MAX_LONG_TEXT = 6000
const MAX_LIST = 60

const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "")

// Links may go to a page on this site (/menu, #packages), a web address, an
// email or a phone number. Nothing else (no javascript: and the like).
export function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null
  const href = value.trim()
  if (!href || href.length > 2000 || /[\u0000-\u001f\u007f\s]/.test(href)) return null
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href
  if (/^\/(?!\/)/.test(href) || href.startsWith("#")) return href
  return null
}

const BLOCKS = new Set(["paragraph", "bulletList", "orderedList", "listItem"])

function cleanMarks(marks: unknown): RichMark[] | undefined {
  if (!Array.isArray(marks)) return undefined
  const out: RichMark[] = []
  for (const mark of marks) {
    if (!mark || typeof mark !== "object") continue
    const type = (mark as { type?: unknown }).type
    if (type === "bold" || type === "italic") out.push({ type })
    if (type === "link") {
      const attrs = (mark as { attrs?: { href?: unknown; target?: unknown } }).attrs ?? {}
      const href = safeHref(attrs.href)
      if (href) out.push({ type: "link", attrs: { href, target: attrs.target === "_blank" ? "_blank" : null } })
    }
    if (type === "textStyle") {
      const color = (mark as { attrs?: { color?: unknown } }).attrs?.color
      const hex = typeof color === "string" ? normalizeHex(color) : null
      if (hex) out.push({ type: "textStyle", attrs: { color: hex } })
    }
  }
  return out.length ? out : undefined
}

function cleanNode(node: unknown, depth: number): RichNode | null {
  if (!node || typeof node !== "object" || depth > 8) return null
  const { type, text, marks, content } = node as Record<string, unknown>
  if (type === "text") {
    const value = str(text, MAX_LONG_TEXT)
    return value ? { type: "text", text: value, marks: cleanMarks(marks) } : null
  }
  if (type === "hardBreak") return { type: "hardBreak" }
  if (typeof type !== "string" || !BLOCKS.has(type)) return null
  const children = Array.isArray(content)
    ? content.map((child) => cleanNode(child, depth + 1)).filter((child): child is RichNode => child !== null)
    : []
  return { type: type as RichNode["type"], content: children }
}

export function cleanRich(value: unknown): string | RichDoc {
  if (typeof value === "string") return value.slice(0, MAX_LONG_TEXT)
  if (!value || typeof value !== "object" || (value as { type?: unknown }).type !== "doc") return ""
  const content = (value as { content?: unknown }).content
  const blocks = Array.isArray(content)
    ? content
        .slice(0, 80)
        .map((node) => cleanNode(node, 0))
        .filter((node): node is RichNode => node !== null && node.type !== "text" && node.type !== "hardBreak")
    : []
  return { type: "doc", content: blocks }
}

const isPhotoRef = (src: string) =>
  /^media:[0-9a-f-]{36}$/.test(src) || builtInPhotos.some((photo) => photo.name === src)

function cleanTable(value: unknown): TableValue {
  const v = (value ?? {}) as { columns?: unknown; rows?: unknown }
  const columns = (Array.isArray(v.columns) ? v.columns : []).slice(0, 6).map((c) => str(c, 80))
  const rows = (Array.isArray(v.rows) ? v.rows : []).slice(0, 30).map((row) => {
    const r = (row ?? {}) as { label?: unknown; cells?: unknown }
    const cells = Array.isArray(r.cells) ? r.cells : []
    return { label: str(r.label, 120), cells: columns.map((_, i) => str(cells[i], 60)) }
  })
  return { columns, rows }
}

export function cleanField(field: Field, value: unknown): unknown {
  switch (field.type) {
    case "text":
      return str(value, field.multiline ? MAX_LONG_TEXT : MAX_TEXT)
    case "slug":
      return slugify(str(value, 200))
    case "link":
      return isLinkTarget(value) ? value : field.optional ? NO_LINK : DEFAULT_LINK
    case "rich":
      return cleanRich(value)
    // What it can do on the page is decided when it's drawn.
    case "code": {
      const code = typeof value === "string" ? value.replace(/\r\n?/g, "\n") : ""
      const problem = tooMuch(code)
      if (problem) throw new Error(problem)
      return code
    }
    case "image": {
      const v = (value ?? {}) as { src?: unknown; alt?: unknown; focus?: unknown }
      const src = str(v.src, 120)
      const focus = str(v.focus, 10)
      return { src: isPhotoRef(src) ? src : "", alt: str(v.alt, 300), ...(/^\d{1,3} \d{1,3}$/.test(focus) && { focus }) }
    }
    case "select":
      return field.options.some((o) => o.value === value) ? value : field.options[0].value
    case "background": {
      const color = str(value, 20)
      return isBackground(color) ? color : (normalizeHex(color) ?? field.own)
    }
    case "group":
      return cleanFields(field.fields, value)
    case "toggle":
      return value === true
    case "colors":
      return (Array.isArray(value) ? value : [])
        .filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c))
        .slice(0, field.max)
    case "list":
      return (Array.isArray(value) ? value : [])
        .slice(0, field.max ?? MAX_LIST)
        .map((item) => cleanFields(field.item, item))
    case "table":
      return cleanTable(value)
  }
}

// Whole-line colors set in "Edit on the page": { "title": "gold", "packages.2.tagline": "#e85d75" }.
// Only paths that point at a text field; a palette key or any valid color.
export function cleanColors(fields: Field[], value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {}
  const out: Record<string, string> = {}
  for (const [path, key] of Object.entries(value as Record<string, unknown>).slice(0, 300)) {
    if (!/^[A-Za-z0-9_.]{1,120}$/.test(path) || typeof key !== "string") continue
    const color = paletteHex(key) ? key : normalizeHex(key)
    const field = fieldAt(fields, path)
    if (color && (field?.type === "text" || field?.type === "rich")) out[path] = color
  }
  return out
}

export function cleanFields(fields: Field[], value: unknown): Record<string, unknown> {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>
  return Object.fromEntries(fields.map((field) => [field.key, cleanField(field, input[field.key])]))
}
