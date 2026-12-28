// The order of the sections on each page, and which are hidden. The first
// section of a page (and the quote box at the end of the menu page and of
// every page made in the editor) stays in place; everything between can be
// moved, hidden, or added to with new sections (src/cms/blocks.ts). Stored as
// the content row "layout.<page>".
import type { BuiltInPage, CustomPage } from "@/cms/types"

export type LayoutPage = BuiltInPage | CustomPage
export type LayoutItem = { id: string; hidden?: boolean }
type LayoutDef = { top: string; items: string[]; bottom?: string; path: string }

const LAYOUTS: Record<BuiltInPage, LayoutDef> = {
  home: {
    top: "home.hero",
    items: [
      "home.ticker",
      "home.family",
      "home.packages",
      "home.menu",
      "home.events",
      "home.gallery",
      "home.how",
      "home.area",
      "home.reviews",
      "home.quote",
    ],
    path: "/",
  },
  menu: {
    top: "menu.intro",
    items: ["menu.signatures", "menu.classics", "menu.riptides", "menu.seasonal", "menu.mission", "menu.kitchen"],
    bottom: "home.quote",
    path: "/menu",
  },
  quote: { top: "quote.desk", items: ["quote.moments"], path: "/quote" },
}

// Layout items that hold more than one editable part.
export const ITEM_LABELS: Record<string, string> = {
  "menu.classics": "Classics and tea",
  "menu.kitchen": "Food: salads, soup and sandwiches",
}

// The editable parts inside those items, in the order they show.
export const ITEM_PARTS: Record<string, string[]> = {
  "menu.classics": ["menu.classics", "menu.tea"],
  "menu.kitchen": ["menu.kitchen", "menu.salads", "menu.soup", "menu.sandwiches"],
}

// ---- Keys -------------------------------------------------------------------
// A page made in the editor is "page.<8 hex>". Its first section, the one with
// the main heading, shares the digits: "header.<8 hex>".
export const isCustomPage = (page: unknown): page is CustomPage => typeof page === "string" && /^page\.[0-9a-f]{8}$/.test(page)
export const isHeaderKey = (key: string) => /^header\.[0-9a-f]{8}$/.test(key)
export const isBlockKey = (key: string) => /^block\.[0-9a-f]{8}$/.test(key)
export const headerKeyOf = (page: CustomPage) => page.replace("page.", "header.")
export const pageOfHeader = (key: string) => key.replace("header.", "page.") as CustomPage

export const isLayoutPage = (page: unknown): page is LayoutPage =>
  typeof page === "string" && (Object.hasOwn(LAYOUTS, page) || isCustomPage(page))
export const layoutKey = (page: LayoutPage) => `layout.${page}`

// What stays in place on a page, and the built-in sections between. A page made
// in the editor has none of those: its own first section, then added sections,
// then the quote form. Its path is its key, which resolveHref turns into the
// address the page has now (src/cms/paths.ts).
export const layoutOf = (page: LayoutPage): LayoutDef =>
  isCustomPage(page) ? { top: headerKeyOf(page), items: [], bottom: "home.quote", path: page } : LAYOUTS[page as BuiltInPage]

// The movable item a section belongs to on a page ("menu.tea" → "menu.classics"),
// or null for the fixed first and last sections and the site settings.
export function layoutItemOf(page: string, key: string): string | null {
  if (!isLayoutPage(page)) return null
  const { items } = layoutOf(page)
  if (isBlockKey(key) || items.includes(key)) return key
  for (const [id, parts] of Object.entries(ITEM_PARTS)) {
    if (parts.includes(key) && items.includes(id)) return id
  }
  return null
}

// Keeps a layout valid: this page's built-in sections and its own added
// sections only, each once; a built-in missing from the list comes back at
// the end, an added section missing from it comes back hidden.
export function normalizeLayout(page: LayoutPage, input: unknown, blocks: Iterable<string>): LayoutItem[] {
  const { items } = layoutOf(page)
  const blockIds = new Set(blocks)
  const seen = new Set<string>()
  const out: LayoutItem[] = []
  for (const raw of Array.isArray(input) ? input : []) {
    const id = raw && typeof raw === "object" && typeof (raw as LayoutItem).id === "string" ? (raw as LayoutItem).id : ""
    if (!id || seen.has(id) || (!items.includes(id) && !blockIds.has(id))) continue
    seen.add(id)
    out.push((raw as LayoutItem).hidden === true ? { id, hidden: true } : { id })
  }
  for (const id of items) if (!seen.has(id)) out.push({ id })
  for (const id of blockIds) if (!seen.has(id)) out.push({ id, hidden: true })
  return out
}

// An order somebody saves, on top of the one that's stored by then. `was` is
// what they started from. Everything they moved, showed, hid, added or took out
// counts, and the rest stays as it's stored: a section somebody else added
// meanwhile isn't hidden, and one that was hidden doesn't come back.
export function mergeOrder(was: LayoutItem[], mine: LayoutItem[], stored: LayoutItem[]): LayoutItem[] {
  const find = (items: LayoutItem[], id: string) => items.find((item) => item.id === id)
  const both = (items: LayoutItem[], other: LayoutItem[]) => items.flatMap(({ id }) => (find(other, id) ? [id] : [])).join()
  const moved = both(was, mine) !== both(mine, was)
  const [order, other] = moved ? [mine, stored] : [stored, mine]
  const out = order.filter(({ id }) => find(mine, id) || !find(was, id)).map(({ id }) => id)
  // What only the other one has goes behind the section it follows there.
  other.forEach(({ id }, i) => {
    if (out.includes(id) || find(was, id)) return
    const before = other.slice(0, i).findLast((item) => out.includes(item.id))
    out.splice(before ? out.indexOf(before.id) + 1 : 0, 0, id)
  })
  return out.map((id) => {
    const [before, now, own] = [find(was, id), find(stored, id), find(mine, id)]
    const theirs = own && (!now || !before || Boolean(own.hidden) !== Boolean(before.hidden))
    return (theirs ? own : now)?.hidden ? { id, hidden: true } : { id }
  })
}
