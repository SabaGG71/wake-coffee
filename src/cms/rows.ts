// The site as a set of stored rows: what each section says, which sections a
// page has and in what order, where the pages are. Pure functions, so the site
// (src/cms/content.ts reads the rows), the editor, which draws the page again
// with every change, and the tests all see the same page.
import { PAGE_HEADER, isBlockType, templateOf, type BlockTypeKey, type HeaderData } from "@/cms/blocks"
import { toContact, type Contact } from "@/cms/contact"
import { isBlockKey, isCustomPage, isHeaderKey, layoutKey, normalizeLayout, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { toPageInfo, type PageInfo } from "@/cms/pages"
import { colorValue } from "@/cms/palette"
import { DEFAULT_SLUGS, SLUG_PAGES, type PagePaths, type SlugPage } from "@/cms/paths"
import { findSection, type SectionData, type SectionKey } from "@/cms/sections"
import type { CustomPage, Row } from "@/cms/types"

export type Rows = Record<string, Row | undefined>

// A section's defaults with whatever was edited on top.
export const sectionOf = <K extends SectionKey>(rows: Rows, key: K) => ({ ...findSection(key)!.defaults, ...rows[key] }) as SectionData<K>

// The top of a page made in the editor: its heading, first lines and photo.
export const headerOf = (rows: Rows, key: string): HeaderData => ({ ...PAGE_HEADER.defaults, ...rows[key] })

// An added section: its type and its fields.
export function blockOf(rows: Rows, id: string): { type: BlockTypeKey; data: Row } | null {
  const row = rows[id]
  return row && isBlockType(row.type) ? { type: row.type, data: { ...templateOf(row.type).defaults, ...row } } : null
}

// ---- Pages -------------------------------------------------------------------

// The pages made in the editor, oldest first.
export const pagesOf = (rows: Rows): PageInfo[] =>
  Object.entries(rows)
    .flatMap(([key, row]) => (row && isCustomPage(key) ? [toPageInfo(key, row)] : []))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

// The ones visitors can open.
export const publishedPagesOf = (rows: Rows) => pagesOf(rows).filter((page) => page.status === "published" && page.slug)

// Where the menu and quote pages are now ("/menu", or the address set in the
// editor), and every published page made there.
type Slugs = Record<SlugPage, string> & { _previous?: Partial<Record<SlugPage, string[]>> }

export function pathsOf(rows: Rows): PagePaths {
  const slugs = sectionOf(rows, "settings.pages") as Slugs
  return {
    menu: `/${slugs.menu || DEFAULT_SLUGS.menu}`,
    quote: `/${slugs.quote || DEFAULT_SLUGS.quote}`,
    ...Object.fromEntries(publishedPagesOf(rows).map((page) => [page.key, `/${page.slug}`])),
  }
}

// The page an address opens: the one that has it now, or else one that had it before.
export function pageAt(rows: Rows, slug: string): SlugPage | CustomPage | null {
  const slugs = sectionOf(rows, "settings.pages") as Slugs
  const pages = publishedPagesOf(rows)
  return (
    SLUG_PAGES.find((page) => slug === (slugs[page] || DEFAULT_SLUGS[page])) ??
    pages.find((page) => page.slug === slug)?.key ??
    SLUG_PAGES.find((page) => slug === DEFAULT_SLUGS[page] || slugs._previous?.[page]?.includes(slug)) ??
    pages.find((page) => page.previous.includes(slug))?.key ??
    null
  )
}

// ---- What a page shows -------------------------------------------------------

export const blockIdsOf = (rows: Rows, page: LayoutPage) =>
  Object.entries(rows).flatMap(([key, row]) => (row && isBlockKey(key) && row.page === page && isBlockType(row.type) ? [key] : []))

// A page's sections in order, hidden ones included.
export const itemsOf = (rows: Rows, page: LayoutPage): LayoutItem[] => normalizeLayout(page, rows[layoutKey(page)]?.items, blockIdsOf(rows, page))

// The ones a visitor sees.
export const shownOn = (rows: Rows, page: LayoutPage): string[] => itemsOf(rows, page).flatMap(({ id, hidden }) => (hidden ? [] : [id]))

// What every section can use besides its own fields.
export type Site = {
  paths: PagePaths
  contact: Contact
  // The sections of the home page a link can go to.
  home: string[]
  // The page as the editor shows it: a picture of the quote form instead of the
  // real one, which counts everyone who sees it.
  editing?: boolean
  // A small picture of one section in the editor: no map either.
  still?: boolean
}

export const siteOf = (rows: Rows, extra?: Pick<Site, "editing" | "still">): Site => ({
  paths: pathsOf(rows),
  contact: toContact(sectionOf(rows, "settings.contact")),
  home: shownOn(rows, "home").filter((id) => id !== "home.packages" || sectionOf(rows, "home.packages").show),
  ...extra,
})

// Line colors chosen in "Edit on the page", as CSS rules on the marks every
// editable element already carries (src/cms/visual.ts). Unlayered, so they
// win over the Tailwind classes the elements have.
export function colorCssOf(rows: Rows): string {
  const rules: string[] = []
  for (const [key, row] of Object.entries(rows)) {
    const colors = row?._colors as Record<string, string> | undefined
    if (!colors || !(findSection(key) || isBlockKey(key) || isHeaderKey(key))) continue
    for (const [path, name] of Object.entries(colors)) {
      const hex = colorValue(name)
      if (hex && /^[A-Za-z0-9_.]+$/.test(path)) rules.push(`[data-cms="${key}:${path}"]{color:${hex}}`)
    }
  }
  return rules.join("")
}
