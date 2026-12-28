// What a save may store. The editor sends the rows it changed; every one is
// checked against what's in the database now and cleaned (src/cms/normalize.ts),
// so only what the fields describe gets in.
import { defFor, isBlockType } from "@/cms/blocks"
import { withChanges, type Changes } from "@/cms/draft"
import { isBlockKey, isCustomPage, isHeaderKey, isLayoutPage, mergeOrder, normalizeLayout, pageOfHeader, type LayoutItem } from "@/cms/layout"
import { cleanColors, cleanFields } from "@/cms/normalize"
import { previousSlugs, slugProblem } from "@/cms/paths"
import { blockIdsOf, itemsOf, pagesOf, type Rows } from "@/cms/rows"
import { findSection } from "@/cms/sections"
import type { Row } from "@/cms/types"

const LAYOUT = "layout."

// A section as it's sent, on top of how it's stored now. Only the fields that
// were changed count (`edited` in src/cms/draft.ts), so two people, or two
// tabs, don't put each other's text back. Without a list of them, all do.
export const onTop = (stored: Row | undefined, input: Row): Row =>
  stored && Array.isArray(input._changed) ? { ...stored, ...Object.fromEntries(input._changed.map((field) => [field, input[field]])) } : input

const listed = (value: unknown) => (Array.isArray(value) ? value : []).filter((item): item is LayoutItem => typeof item?.id === "string")

function cleanRow(stored: Rows, key: string, input: Row): Row {
  const pageExists = (page: unknown) => isLayoutPage(page) && (!isCustomPage(page) || Boolean(stored[page]))
  const before = stored[key]
  if (isBlockKey(key)) {
    // An added section keeps the type and the page it was made with.
    const { type, page } = before ?? input
    if (!isBlockType(type)) throw new Error("That kind of section doesn’t exist.")
    if (!pageExists(page)) throw new Error("That page was deleted.")
    return { type, page, ...fieldsOf(key, { type, page }, input) }
  }
  if (isHeaderKey(key)) {
    if (!pageExists(pageOfHeader(key))) throw new Error("That page was deleted.")
    const row = fieldsOf(key, null, input)
    // A page on the site keeps its main heading, which publishing asks for.
    const live = pagesOf(stored).find((page) => page.key === pageOfHeader(key))?.status === "published"
    if (live && !`${row.title}${row.titleAccent}`.trim()) throw new Error("This page is on the site, so it needs a heading.")
    return row
  }
  if (!findSection(key)) throw new Error("That section doesn’t exist.")
  const row = fieldsOf(key, null, input)
  // Page addresses: valid and different, and the old ones remembered, so they
  // keep opening their page.
  if (key === "settings.pages") {
    const problem = slugProblem(row, pagesOf(stored))
    if (problem) throw new Error(problem)
    row._previous = previousSlugs({ ...findSection(key)!.defaults, ...before }, row)
  }
  return row
}

function fieldsOf(key: string, stored: Row | null, input: Row): Row {
  const { fields, defaults } = defFor(key, stored)!
  const colors = cleanColors(fields, input._colors)
  return { ...cleanFields(fields, { ...defaults, ...input }), ...(Object.keys(colors).length && { _colors: colors }) }
}

// Throws, with a line for the client, when something can't be saved.
export function cleanChanges(stored: Rows, input: unknown): Changes {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Nothing to save.")
  const changes: Changes = {}
  const layouts: [string, Row][] = []
  for (const [key, row] of Object.entries(input as Record<string, unknown>)) {
    if (row !== null && (typeof row !== "object" || Array.isArray(row))) throw new Error("Nothing to save.")
    if (key.startsWith(LAYOUT)) layouts.push([key, (row ?? {}) as Row])
    // Without a row a built-in section says what it comes with. An added one was
    // deleted meanwhile, and comes back whole.
    else if (row) changes[key] = cleanRow(stored, key, onTop(stored[key] ?? (isBlockKey(key) ? undefined : {}), row as Row))
    // Built-in sections can be hidden, and a page goes from its own screen.
    else if (isBlockKey(key)) changes[key] = null
    else throw new Error("Only added sections can be deleted. Built-in ones can be hidden.")
  }
  // The order last: it can only name sections that will be there.
  const rows = withChanges(stored, changes)
  for (const [key, { items, was }] of layouts) {
    const page = key.slice(LAYOUT.length)
    if (!isLayoutPage(page)) throw new Error("That page has no sections to arrange.")
    if (isCustomPage(page) && !stored[page]) throw new Error("That page was deleted.")
    const order = Array.isArray(was) ? mergeOrder(listed(was), listed(items), itemsOf(stored, page)) : items
    changes[key] = { items: normalizeLayout(page, order, blockIdsOf(rows, page)) }
  }
  return changes
}
