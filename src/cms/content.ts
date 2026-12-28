import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { and, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm"
import { db } from "@/db"
import { content } from "@/db/schema"
import { SECTIONS, findSection } from "@/cms/sections"
import { PAGE_HEADER, defFor, hasSample, isBlockType, templateOf } from "@/cms/blocks"
import { headerKeyOf, isBlockKey, isHeaderKey, isLayoutPage, layoutKey, pageOfHeader } from "@/cms/layout"
import type { PageInfo } from "@/cms/pages"
import { DEFAULT_SLUGS, type SlugPage } from "@/cms/paths"
import { pagesOf, type Rows } from "@/cms/rows"
import { PAGES, type CustomPage, type PageKey, type Row } from "@/cms/types"

// Every page of the site reads its text through this one cached query. Saving
// in the editor empties it (src/cms/refresh.ts), so the next visit gets the new
// text. What the rows mean is in src/cms/rows.ts.
export const CMS_TAG = "cms"

export async function getRows(): Promise<Rows> {
  "use cache"
  cacheLife("max")
  cacheTag(CMS_TAG)
  return readRows()
}

// ---- For the editor: always fresh, never cached ----------------------------

// All the rows, or the ones asked for. No database configured (a fresh
// checkout): none, so the defaults from code show. A configured database that
// fails throws instead, so a hiccup is never cached as "no edits" and old pages
// keep being served meanwhile.
export async function readRows(where?: SQL): Promise<Rows> {
  if (!db) return {}
  const rows = await db.select({ key: content.key, data: content.data }).from(content).where(where)
  return Object.fromEntries(rows.map((row) => [row.key, row.data as Row]))
}

// Every page made in the editor, drafts included.
export const readPages = async (): Promise<PageInfo[]> => pagesOf(await readRows(like(content.key, "page.%")))

// One of them, with everything on it: its own row, the top of the page, its
// sections and their order.
export async function readPageRows(page: CustomPage): Promise<Rows | null> {
  const rows = await readRows(rowsOfPage(page))
  return rows[page] ? rows : null
}

export const rowsOfPage = (page: CustomPage) =>
  or(
    inArray(content.key, [page, headerKeyOf(page), layoutKey(page)]),
    and(like(content.key, "block.%"), sql`${content.data}->>'page' = ${page}`),
  )

// The menu and quote pages' addresses as they are now, without the cache.
export async function readBuiltInSlugs(): Promise<Record<SlugPage, string>> {
  const stored = (await readSectionForEditing("settings.pages"))!.value as Record<SlugPage, string>
  return { menu: stored.menu || DEFAULT_SLUGS.menu, quote: stored.quote || DEFAULT_SLUGS.quote }
}

export async function readSectionForEditing(key: string) {
  const row = db ? (await db.select().from(content).where(eq(content.key, key)).limit(1))[0] : undefined
  const stored = (row?.data as Row | undefined) ?? {}
  // An added section, or the top of a page, only exists while its row does.
  const def = findSection(key) || row ? defFor(key, stored) : null
  if (!def) return null
  return {
    def,
    value: { ...def.defaults, ...stored },
    edited: Boolean(row),
    updatedAt: row?.updatedAt?.toISOString() ?? null,
  }
}

// What an added section goes by: its heading, unless that's still example text.
export function blockName(row: Row) {
  const heading = typeof row.title === "string" ? row.title.trim() : ""
  return heading && !hasSample(heading) ? heading : null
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
    ...pagesOf(Object.fromEntries(rows.map((row) => [row.key, row.data as Row]))).map((page): [string, string] => [page.key, page.name]),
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
    const data = row.data as Row
    if (isBlockKey(row.key) && isBlockType(data.type) && isLayoutPage(data.page)) {
      return edit(blockName(data) ?? templateOf(data.type).label, data.page)
    }
    return []
  })
}
