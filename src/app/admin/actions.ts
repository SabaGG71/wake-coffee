"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { inArray, sql } from "drizzle-orm"
import { requireDb } from "@/db"
import { content } from "@/db/schema"
import { SESSION_COOKIE } from "@/cms/auth"
import { readPages, readRows } from "@/cms/content"
import { addSection, duplicateSection, removeSection, showSection, type Changes } from "@/cms/draft"
import { isBlockKey, isCustomPage, isHeaderKey, isLayoutPage, layoutKey, pageOfHeader, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { DEFAULT_SLUGS, previousSlugs } from "@/cms/paths"
import { refreshSite } from "@/cms/refresh"
import { pagesOf, sectionOf, type Rows } from "@/cms/rows"
import { cleanChanges } from "@/cms/save"
import { findSection } from "@/cms/sections"
import { requireEditor } from "@/cms/session"
import type { Row } from "@/cms/types"
import {
  deleteUpload,
  listUploads,
  saveUpload,
  updateUploadAlt,
  uploadUsage,
  type MediaItem,
} from "@/cms/media"

export type ActionResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string }

const fail = (error: unknown): { ok: false; error: string } => ({
  ok: false,
  error: error instanceof Error ? error.message : "Something went wrong. Please try again.",
})

export async function logout() {
  ;(await cookies()).delete(SESSION_COOKIE)
  redirect("/admin/login")
}

// ---- Saving -----------------------------------------------------------------

// Every save of the site's content goes through here: worked out from the rows
// as they are now, checked and cleaned (src/cms/save.ts), stored with one
// insert, and shown on every page right away.
async function store(change: (rows: Rows) => unknown): Promise<Changes> {
  const rows = await readRows()
  const changes = cleanChanges(rows, change(rows))
  const db = requireDb()
  const written = Object.entries(changes).flatMap(([key, data]) => (data ? [{ key, data }] : []))
  const removed = Object.keys(changes).filter((key) => !changes[key])
  if (written.length) {
    await db
      .insert(content)
      .values(written)
      .onConflictDoUpdate({ target: content.key, set: { data: sql`excluded.data`, updatedAt: sql`now()` } })
  }
  if (removed.length) await db.delete(content).where(inArray(content.key, removed))
  refreshSite()
  return changes
}

// Any number of sections and page orders at once: { "home.hero": {...},
// "block.1a2b3c4d": null, "layout.home": { items } }. Returns them as stored.
export async function saveChanges(json: string): Promise<ActionResult<Changes>> {
  await requireEditor()
  try {
    return { ok: true, data: await store(() => JSON.parse(json)) }
  } catch (error) {
    return fail(error)
  }
}

// Removes the edits, so the section shows its original text again.
export async function resetSection(key: string): Promise<ActionResult<{ value: Row }>> {
  await requireEditor()
  const def = findSection(key)
  if (!def) return { ok: false, error: "Added sections have no original to go back to." }
  try {
    const db = requireDb()
    // Back to /menu and /quote; every address used so far still opens its page.
    if (key === "settings.pages") {
      const before = sectionOf(await readRows(), "settings.pages")
      const data = { ...DEFAULT_SLUGS, _previous: previousSlugs(before, DEFAULT_SLUGS) }
      await db
        .insert(content)
        .values({ key, data })
        .onConflictDoUpdate({ target: content.key, set: { data, updatedAt: sql`now()` } })
      refreshSite()
      return { ok: true, data: { value: data } }
    }
    await db.delete(content).where(inArray(content.key, [key]))
    refreshSite()
    return { ok: true, data: { value: def.defaults } }
  } catch (error) {
    return fail(error)
  }
}

// ---- Sections on a page, from the list: show or hide, add, copy, delete ------

function pageIn(rows: Rows, page: string): LayoutPage {
  if (!isLayoutPage(page)) throw new Error("That page has no sections to arrange.")
  if (isCustomPage(page) && !rows[page]) throw new Error("That page was deleted.")
  return page
}
const itemsIn = (changes: Changes, page: string) => (changes[layoutKey(page as LayoutPage)]?.items ?? []) as LayoutItem[]

export async function setSectionVisible(page: string, id: string, visible: boolean): Promise<ActionResult<{ items: LayoutItem[] }>> {
  await requireEditor()
  try {
    const changes = await store((rows) => showSection(rows, pageIn(rows, page), id, visible))
    return { ok: true, data: { items: itemsIn(changes, page) } }
  } catch (error) {
    return fail(error)
  }
}

// A new section at the end of a page, or a copy of one of its sections right
// below it. It's hidden until the client shows it, so nobody sees it half
// done. On a page that's still a draft it shows right away: nobody else sees
// the page yet.
async function add(page: string, make: (rows: Rows, page: LayoutPage, hidden: boolean) => { id: string; changes: Changes } | null) {
  let id = ""
  const changes = await store((rows) => {
    const target = pageIn(rows, page)
    const draft = pagesOf(rows).find((p) => p.key === target)?.status === "draft"
    const made = make(rows, target, !draft)
    if (!made) throw new Error("That section isn’t there anymore.")
    id = made.id
    return made.changes
  })
  return { id, items: itemsIn(changes, page) }
}

export async function createBlock(page: string, row: Row): Promise<ActionResult<{ id: string; items: LayoutItem[] }>> {
  await requireEditor()
  try {
    return { ok: true, data: await add(page, (rows, target, hidden) => addSection(rows, target, row, null, hidden)) }
  } catch (error) {
    return fail(error)
  }
}

export async function copyBlock(page: string, from: string): Promise<ActionResult<{ id: string; items: LayoutItem[] }>> {
  await requireEditor()
  try {
    const data = await add(page, (rows, target, hidden) => {
      const made = duplicateSection(rows, target, from)
      return made && { ...made, changes: { ...made.changes, ...showSection({ ...rows, ...made.changes } as Rows, target, made.id, !hidden) } }
    })
    return { ok: true, data }
  } catch (error) {
    return fail(error)
  }
}

export async function deleteBlock(id: string): Promise<ActionResult<{ items: LayoutItem[] }>> {
  await requireEditor()
  try {
    if (!isBlockKey(id)) return { ok: false, error: "Only added sections can be deleted. Built-in ones can be hidden." }
    let page: unknown
    const changes = await store((rows) => {
      page = rows[id]?.page
      return isLayoutPage(page) ? removeSection(rows, page, id) : { [id]: null }
    })
    return { ok: true, data: { items: itemsIn(changes, String(page)) } }
  } catch (error) {
    return fail(error)
  }
}

// ---- Photos -----------------------------------------------------------------

export async function uploadPhoto(formData: FormData): Promise<ActionResult<MediaItem>> {
  await requireEditor()
  const file = formData.get("file")
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo first." }
  try {
    return { ok: true, data: await saveUpload(file, String(formData.get("alt") ?? "")) }
  } catch (error) {
    return fail(error)
  }
}

export async function listPhotos(): Promise<ActionResult<MediaItem[]>> {
  await requireEditor()
  try {
    return { ok: true, data: await listUploads() }
  } catch (error) {
    return fail(error)
  }
}

export async function updatePhotoAlt(id: string, alt: string): Promise<ActionResult<null>> {
  await requireEditor()
  try {
    await updateUploadAlt(id, alt)
    return { ok: true, data: null }
  } catch (error) {
    return fail(error)
  }
}

// Won't delete a photo a section still shows, unless `force` (the editor asks first).
export async function deletePhoto(id: string, force = false): Promise<ActionResult<{ usedIn: string[] }>> {
  await requireEditor()
  try {
    const pages = new Map((await readPages()).map((page) => [page.key, page.name]))
    const usedIn = (await uploadUsage(id)).map((key) => {
      if (isHeaderKey(key)) return `The top of “${pages.get(pageOfHeader(key)) ?? "a page you made"}”`
      if (isCustomPage(key)) return `The photo for shared links of “${pages.get(key) ?? "a page you made"}”`
      return findSection(key)?.title ?? (isBlockKey(key) ? "A section you added" : key)
    })
    if (usedIn.length && !force) return { ok: true, data: { usedIn } }
    await deleteUpload(id)
    refreshSite()
    return { ok: true, data: { usedIn: [] } }
  } catch (error) {
    return fail(error)
  }
}
