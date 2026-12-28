// Visual editing: the site marks what can be edited in place, and the editor's
// "Edit on the page" view (src/components/admin/visual-editor.tsx) finds those
// marks inside the page it shows.
//
//   data-cms="home.hero:title"              a field (section key : field path)
//   data-cms="home.packages:packages.2.cta" a field inside a list item
//   data-cms="block.1a2b3c4d:tea.title"     a field of one part of a section
//   data-cms-section="home.hero"            the whole section (opens its form)
//
// The attributes are plain data; on the public site they do nothing. `k` is what
// the marks of a section start with: its key, or its key and a part.
import type { Field } from "@/cms/types"

export const mark = (k: string, path: string) => (k.includes(":") ? `${k}.${path}` : `${k}:${path}`)
export const cms = (k: string, path: string) => ({ "data-cms": mark(k, path) })
export const cmsSection = (k: string) => ({ "data-cms-section": k.split(":")[0] })

// A list of photos the page editor can add to and remove from in place.
// "grid": add tiles go at the end (gallery); "overlay": an add button on the
// photo frame (a package's one or two photos). `ratio` shapes the add tile.
export const cmsList = (mark: string, style: "grid" | "overlay", ratio?: string) => ({
  "data-cms-list": mark,
  "data-cms-list-style": style,
  ...(ratio && { "data-cms-tile-ratio": ratio }),
})

export function parseMark(mark: string) {
  const i = mark.indexOf(":")
  return { key: mark.slice(0, i), path: mark.slice(i + 1) }
}

// The field a path points at: "packages.2.tagline" → packages (list) → item → tagline.
export function fieldAt(fields: Field[], path: string): Field | null {
  const parts = path.split(".")
  let list = fields
  let field: Field | null = null
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (/^\d+$/.test(part)) continue
    field = list.find((f) => f.key === part) ?? null
    if (!field) return null
    if (field.type === "list") list = field.item
    if (field.type === "group") list = field.fields
  }
  return field
}

export function getAt(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((v, part) => (v == null ? undefined : (v as Record<string, unknown>)[part]), value)
}

// A copy of `value` with `path` set, copying only what changes.
export function setAt<T>(value: T, path: string, next: unknown): T {
  const [head, ...rest] = path.split(".")
  const isIndex = /^\d+$/.test(head)
  const container = (value ?? (isIndex ? [] : {})) as Record<string, unknown> | unknown[]
  const child = (container as Record<string, unknown>)[head]
  const updated = rest.length ? setAt(child, rest.join("."), next) : next
  if (Array.isArray(container)) {
    const copy = [...container]
    copy[Number(head)] = updated
    return copy as T
  }
  return { ...container, [head]: updated } as T
}
