// What the editor does to the stored rows (src/cms/rows.ts): adding, copying,
// moving and hiding sections, and for "Edit on the page" a history to step back
// through before anything is saved. Pure functions: the page is drawn from the
// rows they return, and a save sends only what's different.
import { COPIED, defFor, partsOf } from "@/cms/blocks"
import { isBlockKey, isCustomPage, layoutKey, layoutOf, mergeOrder, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { DEFAULT_LINK, FORM_LINK } from "@/cms/links"
import { itemsOf, sectionOf, type Rows } from "@/cms/rows"
import type { SectionKey } from "@/cms/sections"
import type { Row } from "@/cms/types"
import { getAt, setAt } from "@/cms/visual"

// Rows to write, or null for one to remove.
export type Changes = Record<string, Row | null>

export const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8)

export function withChanges(rows: Rows, changes: Changes): Rows {
  const next = { ...rows }
  for (const [key, row] of Object.entries(changes)) {
    if (row) next[key] = row
    else delete next[key]
  }
  return next
}

// Everything a section holds: what was changed, and what it comes with for the rest.
export function valueOf(rows: Rows, key: string): Row {
  const row = rows[key] ?? {}
  const defaults = Object.entries(defFor(key, rows[key])?.defaults ?? {})
  return { ...row, ...Object.fromEntries(defaults.filter(([field]) => !(field in row))) }
}

// ---- Sections on a page ------------------------------------------------------

const layoutWith = (page: LayoutPage, items: LayoutItem[]): Changes => ({ [layoutKey(page)]: { items } })

// A new section right below `after` (the page's first section puts it at the
// top, null at the end).
export function addSection(rows: Rows, page: LayoutPage, row: Row, after: string | null, hidden: boolean): { id: string; changes: Changes } {
  const id = `block.${newId()}`
  const items = itemsOf(rows, page)
  const at = after === layoutOf(page).top ? 0 : after ? items.findIndex((item) => item.id === after) + 1 : items.length
  items.splice(at, 0, hidden ? { id, hidden } : { id })
  return { id, changes: { [id]: { ...row, page }, ...layoutWith(page, items) } }
}

const without = (row: Row, ...keys: string[]) => Object.fromEntries(Object.entries(row).filter(([key]) => !keys.includes(key)))

export const canCopy = (id: string) => isBlockKey(id) || COPIED.includes(id as SectionKey)

// A section as a row of its own, ready to go on any page. A built-in one takes
// its parts along, and the colors of their lines.
export function copyOf(rows: Rows, id: string): Row | null {
  if (isBlockKey(id)) return rows[id] ? { ...rows[id] } : null
  if (!canCopy(id)) return null
  const colors: Record<string, string> = {}
  const own = (key: string, prefix = ""): Row => {
    const row = sectionOf(rows, key as SectionKey) as Row
    for (const [path, color] of Object.entries((row._colors as Record<string, string> | undefined) ?? {})) colors[prefix + path] = color
    return without(row, "_colors", "show")
  }
  const row = { type: id, ...own(id), ...Object.fromEntries(partsOf(id).map(({ key, name }) => [name, own(key, `${name}.`)])) }
  return Object.keys(colors).length ? { ...row, _colors: colors } : row
}

export function duplicateSection(rows: Rows, page: LayoutPage, id: string) {
  const row = copyOf(rows, id)
  return row && addSection(rows, page, row, id, Boolean(itemsOf(rows, page).find((item) => item.id === id)?.hidden))
}

// The same row, with everything that pointed at `from` pointing at `to`.
export function relink(value: unknown, from: string, to: string): unknown {
  if (value === from) return to
  if (Array.isArray(value)) return value.map((item) => relink(item, from, to))
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, relink(v, from, to)]))
  return value
}

// Buttons that jumped to the section go to the quote form instead.
export function removeSection(rows: Rows, page: LayoutPage, id: string): Changes {
  const changes: Changes = { [id]: null }
  for (const [key, row] of Object.entries(rows)) {
    if (!row || key === id || key === layoutKey(page) || !JSON.stringify(row).includes(`"${id}"`)) continue
    changes[key] = relink(row, id, isCustomPage(page) ? FORM_LINK : DEFAULT_LINK) as Row
  }
  return { ...changes, ...layoutWith(page, itemsOf(rows, page).filter((item) => item.id !== id)) }
}

export function moveSection(rows: Rows, page: LayoutPage, id: string, by: -1 | 1): Changes {
  const items = itemsOf(rows, page)
  const from = items.findIndex((item) => item.id === id)
  const to = from + by
  if (from < 0 || !items[to]) return {}
  ;[items[from], items[to]] = [items[to], items[from]]
  return layoutWith(page, items)
}

export const showSection = (rows: Rows, page: LayoutPage, id: string, shown: boolean): Changes =>
  layoutWith(
    page,
    itemsOf(rows, page).map((item) => (item.id === id ? (shown ? { id } : { id, hidden: true }) : item)),
  )

// ---- Unsaved changes, and the way back -----------------------------------------

export type Draft = {
  // As the database has them.
  saved: Rows
  // As the page shows them.
  rows: Rows
  past: Rows[]
  future: Rows[]
  // The latest step, so typing in one field counts as one.
  last?: { tag: string; at: number }
}

const STEPS = 100
const PAUSE = 1000

export const startDraft = (rows: Rows): Draft => ({ saved: rows, rows, past: [], future: [] })

// `tag` names what's being typed in. Without a pause it stays one step.
export function change(draft: Draft, changes: Changes, tag?: string, at = Date.now()): Draft {
  const rows = withChanges(draft.rows, changes)
  if (!differing(draft.rows, rows).length) return draft
  const typing = tag !== undefined && draft.last?.tag === tag && at - draft.last.at < PAUSE
  return {
    ...draft,
    rows,
    past: typing ? draft.past : [...draft.past, draft.rows].slice(-STEPS),
    future: [],
    last: tag === undefined ? undefined : { tag, at },
  }
}

export function undo(draft: Draft): Draft {
  const rows = draft.past.at(-1)
  return rows ? { ...draft, rows, past: draft.past.slice(0, -1), future: [draft.rows, ...draft.future], last: undefined } : draft
}

export function redo(draft: Draft): Draft {
  const [rows, ...future] = draft.future
  return rows ? { ...draft, rows, past: [...draft.past, draft.rows], future, last: undefined } : draft
}

const same = (a: unknown, b: unknown) => a === b || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b))

const changedFields = (before: Row, now: Row) => [...new Set([...Object.keys(before), ...Object.keys(now)])].filter((field) => !same(before[field], now[field]))

// What a save sends for a section: all of it, and which fields were changed.
// Only those are stored, so what somebody else saved in it meanwhile stays
// (src/cms/save.ts).
export const edited = (before: Row, now: Row): Row => ({ ...now, _changed: changedFields(before, now) })

const pageOfLayout = (key: string) => (key.startsWith("layout.") ? (key.slice("layout.".length) as LayoutPage) : null)

// The keys of the rows that differ between two states. A section put back the
// way it comes doesn't.
export const differing = (a: Rows, b: Rows) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((key) => a[key] !== b[key] && !same(valueOf(a, key), valueOf(b, key)))

// Everything a save sends. A new section goes as it is, a deleted one as null,
// and an order of sections says what it was before.
export const unsaved = ({ saved, rows }: Draft): Changes =>
  Object.fromEntries(
    differing(saved, rows).map((key): [string, Row | null] => {
      const page = pageOfLayout(key)
      if (page) return [key, { items: itemsOf(rows, page), was: itemsOf(saved, page) }]
      if (isBlockKey(key) && !(saved[key] && rows[key])) return [key, rows[key] ?? null]
      return [key, edited(valueOf(saved, key), valueOf(rows, key))]
    }),
  )

// How many things changed, the way a person counts: adding a section is one,
// not a section and an order.
export function countUnsaved(draft: Draft): number {
  return differing(draft.saved, draft.rows).filter((key) => {
    const page = pageOfLayout(key)
    if (!page) return true
    const before = itemsOf(draft.saved, page)
    const now = itemsOf(draft.rows, page)
    const inBoth = (items: LayoutItem[], other: LayoutItem[]) => items.filter(({ id }) => other.some((item) => item.id === id))
    return !same(inBoth(before, now), inBoth(now, before))
  }).length
}

// After a save. `sent` is how everything was when it went out, `stored` how the
// database has the sections in it now. Whatever was typed meanwhile stays,
// unsaved. The steps back go along, so they only take back what was done here.
export function afterSave(draft: Draft, sent: Rows, stored: Changes): Draft {
  const onTop = (rows: Rows): Rows => {
    const next = Object.entries(stored).flatMap(([key, row]): [string, Row | null][] => {
      if (same(rows[key], sent[key])) return [[key, row]]
      // A section that wasn't there yet, or was deleted, stays that way.
      if (!row || (isBlockKey(key) && !rows[key])) return []
      const page = pageOfLayout(key)
      if (page) return [[key, { items: mergeOrder(itemsOf(sent, page), itemsOf(rows, page), row.items as LayoutItem[]) }]]
      const [before, now] = [valueOf(sent, key), valueOf(rows, key)]
      const own = changedFields(before, now)
      return [[key, { ...without(row, ...own), ...Object.fromEntries(own.flatMap((field) => (field in now ? [[field, now[field]]] : []))) }]]
    })
    return withChanges(rows, Object.fromEntries(next))
  }
  return { ...draft, saved: withChanges(draft.saved, stored), rows: onTop(draft.rows), past: draft.past.map(onTop), future: draft.future.map(onTop), last: undefined }
}

// Back to what's saved. A step like any other, so it can be undone too.
export const discard = (draft: Draft): Draft => ({ ...draft, rows: draft.saved, past: [...draft.past, draft.rows].slice(-STEPS), future: [], last: undefined })

// ---- One field -----------------------------------------------------------------

// The colors of single lines are kept by place ("items.2.title"). When a list
// is reordered, or something in it removed, they go along with their lines.
function moveColors(colors: Record<string, string>, path: string, before: unknown, after: unknown): Record<string, string> {
  if (before === after || !before || !after || typeof before !== "object" || typeof after !== "object") return colors
  if (!Array.isArray(before) || !Array.isArray(after)) {
    return Object.keys(before).reduce((all, key) => moveColors(all, `${path}.${key}`, (before as Row)[key], (after as Row)[key]), colors)
  }
  const place = before.map((item, i) => (after.includes(item) ? after.indexOf(item) : before.length === after.length ? i : -1))
  const out: Record<string, string> = {}
  for (const [key, color] of Object.entries(colors)) {
    const [, index, rest] = key.startsWith(`${path}.`) ? (/^(\d+)(.*)$/.exec(key.slice(path.length + 1)) ?? []) : []
    const to = index === undefined ? null : place[Number(index)]
    if (to === null) out[key] = color
    else if (to !== undefined && to >= 0) out[`${path}.${to}${rest}`] = color
  }
  return out
}

// A section with one field changed, wherever it sits: "title", "items.2.image".
export function setField(row: Row, path: string, value: unknown): Row {
  const next = setAt(row, path, value)
  const colors = row._colors as Record<string, string> | undefined
  return colors ? { ...next, _colors: moveColors(colors, path, getAt(row, path), value) } : next
}

// The color of one line ("gold", "#e85d75"), or null for the original.
export function setColor(row: Row, path: string, color: string | null): Row {
  return { ...row, _colors: { ...without((row._colors as Row | undefined) ?? {}, path), ...(color && { [path]: color }) } }
}
