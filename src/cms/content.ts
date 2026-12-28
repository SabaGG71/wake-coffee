import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm"
import { db } from "@/db"
import { content } from "@/db/schema"
import { SECTIONS, findSection, type SectionData, type SectionKey } from "@/cms/sections"
import { colorValue } from "@/cms/palette"
import { BLOCK_TYPES, PAGE_HEADER, defFor, isBlockType, type BlockTypeKey, type HeaderData } from "@/cms/blocks"
import {
  headerKeyOf,
  isBlockKey,
  isCustomPage,
  isHeaderKey,
  isLayoutPage,
  layoutKey,
  layoutOf,
  normalizeLayout,
  pageOfHeader,
  type LayoutItem,
  type LayoutPage,
} from "@/cms/layout"
import { questionsOn, toPageInfo, type PageInfo } from "@/cms/pages"
import { PAGES, type CustomPage, type PageKey, type SectionDef } from "@/cms/types"
import { DEFAULT_SLUGS, SLUG_PAGES, type PagePaths, type SlugPage } from "@/cms/paths"

// Every page reads its text through this one cached query. Saving in the
// editor empties it (src/cms/refresh.ts), so the next visit gets the new text.
export const CMS_TAG = "cms"

type Stored = Record<string, Record<string, unknown>>

async function loadContent(): Promise<Stored> {
  "use cache"
  cacheLife("max")
  cacheTag(CMS_TAG)
  // No database configured (a fresh checkout): show the defaults from code.
  // A configured database that fails throws instead, so a hiccup is never
  // cached as "no edits" and old pages keep being served meanwhile.
  if (!db) return {}
  const rows = await db.select({ key: content.key, data: content.data }).from(content)
  return Object.fromEntries(rows.map((row) => [row.key, row.data as Record<string, unknown>]))
}

// The section's defaults with whatever was edited on top.
export async function getSection<K extends SectionKey>(key: K): Promise<SectionData<K>> {
  const all = await loadContent()
  const def = findSection(key)!
  return { ...def.defaults, ...(all[key] ?? {}) } as SectionData<K>
}

// Line colors chosen in "Edit on the page", as CSS rules on the marks every
// editable element already carries (src/cms/visual.ts). Unlayered, so they
// win over the Tailwind classes the elements have.
export async function getColorCss(): Promise<string> {
  const all = await loadContent()
  const rules: string[] = []
  for (const [key, data] of Object.entries(all)) {
    const colors = data._colors as Record<string, string> | undefined
    if (!colors || !(findSection(key) || isBlockKey(key) || isHeaderKey(key))) continue
    for (const [path, name] of Object.entries(colors)) {
      const hex = colorValue(name)
      if (hex && /^[A-Za-z0-9_.]+$/.test(path)) rules.push(`[data-cms="${key}:${path}"]{color:${hex}}`)
    }
  }
  return rules.join("")
}

// The pages made in the editor, from a set of stored rows, oldest first.
function pagesOf(rows: Stored): PageInfo[] {
  return Object.entries(rows)
    .flatMap(([key, data]) => (isCustomPage(key) ? [toPageInfo(key, data)] : []))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

// The ones visitors can open.
export async function getPublishedPages(): Promise<PageInfo[]> {
  return pagesOf(await loadContent()).filter((page) => page.status === "published" && page.slug)
}

// One of them, published or not, for the editor's preview.
export async function getCustomPage(key: CustomPage): Promise<PageInfo | null> {
  const data = (await loadContent())[key]
  return data ? toPageInfo(key, data) : null
}

// The top of a page made in the editor: its heading, first lines and photo.
export async function getHeader(key: string): Promise<HeaderData> {
  const all = await loadContent()
  return { ...PAGE_HEADER.defaults, ...(all[key] ?? {}) }
}

export async function getQuestions(page: LayoutPage) {
  const [all, items] = await Promise.all([loadContent(), getLayout(page)])
  return questionsOn(all, items)
}

// Where the menu and quote pages are now ("/menu", or the address set in the
// editor), and every published page made there.
type Slugs = Record<SlugPage, string> & { _previous?: Partial<Record<SlugPage, string[]>> }

export async function getPaths(): Promise<PagePaths> {
  const [s, pages] = await Promise.all([getSection("settings.pages") as Promise<Slugs>, getPublishedPages()])
  return {
    menu: `/${s.menu || DEFAULT_SLUGS.menu}`,
    quote: `/${s.quote || DEFAULT_SLUGS.quote}`,
    ...Object.fromEntries(pages.map((page) => [page.key, `/${page.slug}`])),
  }
}

// The page an address opens: the one that has it now, or else one that had it before.
export async function resolveSlug(slug: string): Promise<SlugPage | CustomPage | null> {
  const [s, pages] = await Promise.all([getSection("settings.pages") as Promise<Slugs>, getPublishedPages()])
  return (
    SLUG_PAGES.find((page) => slug === (s[page] || DEFAULT_SLUGS[page])) ??
    pages.find((page) => page.slug === slug)?.key ??
    SLUG_PAGES.find((page) => slug === DEFAULT_SLUGS[page] || s._previous?.[page]?.includes(slug)) ??
    pages.find((page) => page.previous.includes(slug))?.key ??
    null
  )
}

// The added sections of a page, from a set of stored rows.
function blocksOf(rows: Stored, page: LayoutPage) {
  return Object.entries(rows)
    .filter(([key, data]) => isBlockKey(key) && data.page === page && isBlockType(data.type))
    .map(([key]) => key)
}

// The sections a page shows, in order. Hidden ones are left out, except in
// the editor's preview, which marks them instead.
export async function getLayout(page: LayoutPage, withHidden = false): Promise<LayoutItem[]> {
  const all = await loadContent()
  const stored = (all[layoutKey(page)] as { items?: unknown } | undefined)?.items
  const items = normalizeLayout(page, stored, blocksOf(all, page))
  return withHidden ? items : items.filter((item) => !item.hidden)
}

// An added section: its type, page and fields (defaults with edits on top).
export async function getBlock(id: string) {
  const all = await loadContent()
  const data = all[id]
  if (!data || !isBlockType(data.type)) return null
  const type = data.type as BlockTypeKey
  return { type, data: { ...BLOCK_TYPES[type].defaults, ...data } }
}

// ---- For the editor: always fresh, never cached ----------------------------

// A page's whole layout, hidden sections included, with what each added section is.
export async function readLayoutForEditing(page: LayoutPage) {
  const rows: Stored = db
    ? Object.fromEntries(
        (
          await db
            .select({ key: content.key, data: content.data })
            .from(content)
            .where(or(eq(content.key, layoutKey(page)), like(content.key, "block.%")))
        ).map((row) => [row.key, row.data as Record<string, unknown>]),
      )
    : {}
  const blockIds = blocksOf(rows, page)
  const items = normalizeLayout(page, (rows[layoutKey(page)] as { items?: unknown } | undefined)?.items, blockIds)
  const blocks = Object.fromEntries(
    blockIds.map((id) => [id, { type: rows[id].type as BlockTypeKey, title: String(rows[id].title ?? "") }]),
  )
  const { top, bottom } = layoutOf(page)
  return { items, blocks, top, bottom: bottom ?? null }
}

// Every page made in the editor, drafts included.
export async function readPages(): Promise<PageInfo[]> {
  if (!db) return []
  const rows = await db.select({ key: content.key, data: content.data }).from(content).where(like(content.key, "page.%"))
  return pagesOf(Object.fromEntries(rows.map((row) => [row.key, row.data as Record<string, unknown>])))
}

// One of them, with everything on it: its own row, the top of the page, its
// sections and their order.
export async function readPageRows(page: CustomPage): Promise<Stored | null> {
  if (!db) return null
  const rows = await db.select({ key: content.key, data: content.data }).from(content).where(rowsOfPage(page))
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.data as Record<string, unknown>]))
  return stored[page] ? stored : null
}

export const rowsOfPage = (page: CustomPage) =>
  or(
    inArray(content.key, [page, headerKeyOf(page), layoutKey(page)]),
    and(like(content.key, "block.%"), sql`${content.data}->>'page' = ${page}`),
  )

// The menu and quote pages' addresses as they are now, without the cache.
export async function readBuiltInSlugs(): Promise<Record<SlugPage, string>> {
  const stored = (await readSectionForEditing("settings.pages"))!.value as Slugs
  return { menu: stored.menu || DEFAULT_SLUGS.menu, quote: stored.quote || DEFAULT_SLUGS.quote }
}

export async function readSectionForEditing(key: string) {
  const row = db ? (await db.select().from(content).where(eq(content.key, key)).limit(1))[0] : undefined
  const stored = (row?.data as Record<string, unknown> | undefined) ?? {}
  // An added section, or the top of a page, only exists while its row does.
  const def: SectionDef | null = findSection(key) || row ? defFor(key, stored) : null
  if (!def) return null
  return {
    def,
    block: isBlockKey(key) ? { type: stored.type as BlockTypeKey, page: stored.page as LayoutPage } : null,
    value: { ...def.defaults, ...stored },
    edited: Boolean(row),
    updatedAt: row?.updatedAt?.toISOString() ?? null,
  }
}

// Everything that has been edited, by section key (for thumbnails in the editor).
export async function readStoredContent(): Promise<Stored> {
  if (!db) return {}
  const rows = await db.select({ key: content.key, data: content.data }).from(content)
  return Object.fromEntries(rows.map((row) => [row.key, row.data as Record<string, unknown>]))
}

// Every edited section, built-in or added, newest first.
export async function listEdits(): Promise<{ key: string; title: string; page: PageKey; pageTitle: string; updatedAt: string }[]> {
  if (!db) return []
  const rows = await db
    .select({ key: content.key, data: content.data, updatedAt: content.updatedAt })
    .from(content)
    .orderBy(desc(content.updatedAt))
  const names = new Map<string, string>([
    ...PAGES.map((page): [string, string] => [page.key, page.title]),
    ...pagesOf(Object.fromEntries(rows.map((row) => [row.key, row.data as Record<string, unknown>]))).map((page): [string, string] => [page.key, page.name]),
  ])
  return rows.flatMap((row) => {
    const updatedAt = row.updatedAt.toISOString()
    const edit = (title: string, page: PageKey) => {
      const pageTitle = names.get(page)
      return pageTitle ? [{ key: row.key, title, page, pageTitle, updatedAt }] : []
    }
    const section = SECTIONS.find((s) => s.key === row.key)
    if (section) return edit(section.title, section.page)
    if (isHeaderKey(row.key)) return edit(PAGE_HEADER.title, pageOfHeader(row.key))
    const data = row.data as Record<string, unknown>
    if (isBlockKey(row.key) && isBlockType(data.type) && isLayoutPage(data.page)) {
      const heading = typeof data.title === "string" && data.title.trim() ? data.title.trim() : BLOCK_TYPES[data.type].label
      return edit(heading, data.page)
    }
    return []
  })
}
