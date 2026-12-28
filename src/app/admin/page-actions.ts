"use server"

// Pages made in the editor: create or copy one, change its address and what
// Google sees, publish it, take it down, delete it. Every action checks the
// session, and every address is checked again here whatever the screen said.
import { updateTag } from "next/cache"
import { eq, sql } from "drizzle-orm"
import type { ActionResult } from "@/app/admin/actions"
import { CMS_TAG, readBuiltInSlugs, readPageRows, readPages, readSectionForEditing, rowsOfPage } from "@/cms/content"
import { headerKeyOf, isCustomPage } from "@/cms/layout"
import { cleanFields } from "@/cms/normalize"
import { PAGE_FIELDS, checkBeforePublish, toPageInfo, type PageInfo } from "@/cms/pages"
import { pageSlugProblem, previousPageSlugs, slugify } from "@/cms/paths"
import { requireEditor } from "@/cms/session"
import { buildPage, copyPage, isStarter } from "@/cms/starters"
import type { CustomPage } from "@/cms/types"
import { requireDb } from "@/db"
import { content } from "@/db/schema"

const GONE = "That page was deleted."
const MAX_PAGES = 100

const fail = (error: unknown): { ok: false; error: string } => ({
  ok: false,
  error: error instanceof Error ? error.message : "Something went wrong. Please try again.",
})

async function addressProblem(slug: string, key: CustomPage | null) {
  const [pages, builtIn] = await Promise.all([readPages(), readBuiltInSlugs()])
  return pageSlugProblem(slug, key, pages, builtIn)
}

async function savePageRow(key: CustomPage, data: Record<string, unknown>) {
  await requireDb().update(content).set({ data, updatedAt: sql`now()` }).where(eq(content.key, key))
  updateTag(CMS_TAG)
}

// A new page, always a draft. `from` is a ready layout, or the key of the page
// to copy. All its rows go in with one insert, so there's never half a page.
export async function createPage(input: { from: string; name: string; slug: string }): Promise<ActionResult<{ page: CustomPage }>> {
  await requireEditor()
  try {
    const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120)
    if (!name) return { ok: false, error: "Give the page a name first." }
    const slug = slugify(String(input.slug ?? ""))
    const problem = await addressProblem(slug, null)
    if (problem) return { ok: false, error: problem }
    if ((await readPages()).length >= MAX_PAGES) return { ok: false, error: "That’s the most pages the editor can hold. Delete one first." }

    let made: ReturnType<typeof copyPage> = null
    if (isStarter(input.from)) {
      const contact = (await readSectionForEditing("settings.contact"))!.value as { region?: string }
      made = buildPage(input.from, { name, slug }, contact.region ?? "")
    } else if (isCustomPage(input.from)) {
      const stored = await readPageRows(input.from)
      made = stored && copyPage(stored, input.from, { name, slug })
    }
    if (!made) return { ok: false, error: "The page to start from isn’t there anymore. Pick another one." }

    await requireDb().insert(content).values(made.rows)
    updateTag(CMS_TAG)
    return { ok: true, data: { page: made.page } }
  } catch (error) {
    return fail(error)
  }
}

// Name, address, Google and sharing. A new address takes effect right away,
// and on a page that has been live the old one keeps opening it.
export async function savePage(key: string, json: string): Promise<ActionResult<{ page: PageInfo }>> {
  await requireEditor()
  if (!isCustomPage(key)) return { ok: false, error: GONE }
  try {
    const stored = (await readPageRows(key))?.[key]
    if (!stored) return { ok: false, error: GONE }
    const before = toPageInfo(key, stored)
    const input = cleanFields(Object.values(PAGE_FIELDS), JSON.parse(json)) as Record<string, unknown> & { name: string; slug: string }
    input.name = input.name.trim()
    if (!input.name) return { ok: false, error: "Give the page a name first." }
    const problem = await addressProblem(input.slug, key)
    if (problem) return { ok: false, error: problem }
    const previous = previousPageSlugs(before.previous, before.publishedAt ? before.slug : "", input.slug)
    const data = { ...stored, ...input, _previous: previous }
    await savePageRow(key, data)
    return { ok: true, data: { page: toPageInfo(key, data) } }
  } catch (error) {
    return fail(error)
  }
}

export async function setPagePublished(key: string, published: boolean): Promise<ActionResult<{ page: PageInfo }>> {
  await requireEditor()
  if (!isCustomPage(key)) return { ok: false, error: GONE }
  try {
    const rows = await readPageRows(key)
    const stored = rows?.[key]
    if (!stored) return { ok: false, error: GONE }
    const page = toPageInfo(key, stored)
    if (published) {
      const header = (await readSectionForEditing(headerKeyOf(key)))!.value as Parameters<typeof checkBeforePublish>[1]
      const problem = checkBeforePublish(page, header, []).problem ?? (await addressProblem(page.slug, key))
      if (problem) return { ok: false, error: problem }
    }
    const data = {
      ...stored,
      status: published ? "published" : "draft",
      ...(published && !page.publishedAt && { publishedAt: new Date().toISOString() }),
    }
    await savePageRow(key, data)
    return { ok: true, data: { page: toPageInfo(key, data) } }
  } catch (error) {
    return fail(error)
  }
}

// The page and everything on it, in one statement. Its photos stay in Photos.
export async function deletePage(key: string): Promise<ActionResult<null>> {
  await requireEditor()
  if (!isCustomPage(key)) return { ok: false, error: GONE }
  try {
    await requireDb().delete(content).where(rowsOfPage(key))
    updateTag(CMS_TAG)
    return { ok: true, data: null }
  } catch (error) {
    return fail(error)
  }
}
