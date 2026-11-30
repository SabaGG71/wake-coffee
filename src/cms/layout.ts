// The order of the sections on each page, and which are hidden. The first
// section of a page (and the quote box at the end of the menu page) stays in
// place; everything between can be moved, hidden, or added to with new
// sections (src/cms/blocks.ts). Stored as the content row "layout.<page>".

export type LayoutPage = "home" | "menu" | "quote"
export type LayoutItem = { id: string; hidden?: boolean }

export const LAYOUTS: Record<LayoutPage, { top: string; items: string[]; bottom?: string; path: string }> = {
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

export const isLayoutPage = (page: string): page is LayoutPage => page in LAYOUTS
export const layoutKey = (page: LayoutPage) => `layout.${page}`
export const isBlockKey = (key: string) => /^block\.[0-9a-f]{8}$/.test(key)

// The movable item a section belongs to on a page ("menu.tea" → "menu.classics"),
// or null for the fixed first and last sections and the site settings.
export function layoutItemOf(page: string, key: string): string | null {
  if (!isLayoutPage(page)) return null
  if (isBlockKey(key) || LAYOUTS[page].items.includes(key)) return key
  for (const [id, parts] of Object.entries(ITEM_PARTS)) {
    if (parts.includes(key) && LAYOUTS[page].items.includes(id)) return id
  }
  return null
}

// Keeps a layout valid: this page's built-in sections and its own added
// sections only, each once; a built-in missing from the list comes back at
// the end, an added section missing from it comes back hidden.
export function normalizeLayout(page: LayoutPage, input: unknown, blocks: Iterable<string>): LayoutItem[] {
  const def = LAYOUTS[page]
  const blockIds = new Set(blocks)
  const seen = new Set<string>()
  const out: LayoutItem[] = []
  for (const raw of Array.isArray(input) ? input : []) {
    const id = raw && typeof raw === "object" && typeof (raw as LayoutItem).id === "string" ? (raw as LayoutItem).id : ""
    if (!id || seen.has(id) || (!def.items.includes(id) && !blockIds.has(id))) continue
    seen.add(id)
    out.push((raw as LayoutItem).hidden === true ? { id, hidden: true } : { id })
  }
  for (const id of def.items) if (!seen.has(id)) out.push({ id })
  for (const id of blockIds) if (!seen.has(id)) out.push({ id, hidden: true })
  return out
}
