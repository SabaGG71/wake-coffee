import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { desc, eq, like, or } from "drizzle-orm"
import { db } from "@/db"
import { content } from "@/db/schema"
import { SECTIONS, findSection, type SectionData, type SectionKey } from "@/cms/sections"
import { colorValue } from "@/cms/palette"
import { BLOCK_TYPES, blockDef, isBlockType, type BlockTypeKey } from "@/cms/blocks"
import { LAYOUTS, isBlockKey, layoutKey, normalizeLayout, type LayoutItem, type LayoutPage } from "@/cms/layout"
import type { PageKey, SectionDef } from "@/cms/types"
import { DEFAULT_SLUGS, SLUG_PAGES, type PagePaths, type SlugPage } from "@/cms/paths"

// Every page reads its text through this one cached query. Saving in the
// editor calls updateTag(CMS_TAG), so the next visit gets the new text.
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
    if (!colors || !(findSection(key) || isBlockKey(key))) continue
    for (const [path, name] of Object.entries(colors)) {
      const hex = colorValue(name)
      if (hex && /^[A-Za-z0-9_.]+$/.test(path)) rules.push(`[data-cms="${key}:${path}"]{color:${hex}}`)
    }
  }
  return rules.join("")
}

// Where the menu and quote pages are now ("/menu", or the address set in the editor).
type Slugs = Record<SlugPage, string> & { _previous?: Partial<Record<SlugPage, string[]>> }

export async function getPaths(): Promise<PagePaths> {
  const s = (await getSection("settings.pages")) as Slugs
  return { menu: `/${s.menu || DEFAULT_SLUGS.menu}`, quote: `/${s.quote || DEFAULT_SLUGS.quote}` }
}

// The page an address opens: its address now, or one it had before.
export async function resolveSlug(slug: string): Promise<{ page: SlugPage; old: boolean } | null> {
  const s = (await getSection("settings.pages")) as Slugs
  for (const page of SLUG_PAGES) if (slug === (s[page] || DEFAULT_SLUGS[page])) return { page, old: false }
  for (const page of SLUG_PAGES) {
    if ([...(s._previous?.[page] ?? []), DEFAULT_SLUGS[page]].includes(slug)) return { page, old: true }
  }
  return null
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
  return { type, page: data.page as LayoutPage, data: { ...BLOCK_TYPES[type].defaults, ...data } }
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
  return { items, blocks, top: LAYOUTS[page].top, bottom: LAYOUTS[page].bottom ?? null }
}

export async function readSectionForEditing(key: string) {
  const row = db ? (await db.select().from(content).where(eq(content.key, key)).limit(1))[0] : undefined
  const stored = (row?.data as Record<string, unknown> | undefined) ?? {}
  let def: SectionDef | null = findSection(key) as SectionDef | null
  if (!def && isBlockKey(key) && isBlockType(stored.type) && typeof stored.page === "string" && stored.page in LAYOUTS) {
    def = blockDef(key, stored.type, stored.page as LayoutPage)
  }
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
export async function listEdits(): Promise<{ key: string; title: string; page: PageKey; updatedAt: string }[]> {
  if (!db) return []
  const rows = await db
    .select({ key: content.key, data: content.data, updatedAt: content.updatedAt })
    .from(content)
    .orderBy(desc(content.updatedAt))
  return rows.flatMap((row) => {
    const updatedAt = row.updatedAt.toISOString()
    const section = SECTIONS.find((s) => s.key === row.key)
    if (section) return [{ key: row.key, title: section.title, page: section.page as PageKey, updatedAt }]
    const data = row.data as Record<string, unknown>
    if (isBlockKey(row.key) && isBlockType(data.type) && typeof data.page === "string" && data.page in LAYOUTS) {
      const heading = typeof data.title === "string" && data.title.trim() ? data.title.trim() : BLOCK_TYPES[data.type].label
      return [{ key: row.key, title: heading, page: data.page as PageKey, updatedAt }]
    }
    return []
  })
}
