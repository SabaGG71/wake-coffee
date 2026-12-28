"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { updateTag } from "next/cache"
import { eq, sql } from "drizzle-orm"
import { requireDb } from "@/db"
import { content } from "@/db/schema"
import { SESSION_COOKIE } from "@/cms/auth"
import { CMS_TAG, readLayoutForEditing, readPages, readSectionForEditing } from "@/cms/content"
import { isBlockType, startingValues } from "@/cms/blocks"
import {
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
import { cleanColors, cleanFields } from "@/cms/normalize"
import { DEFAULT_SLUGS, previousSlugs, slugProblem } from "@/cms/paths"
import { findSection } from "@/cms/sections"
import { requireEditor } from "@/cms/session"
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

// The page a change is for: a built-in one, or one made in the editor that's
// still there (another tab may have deleted it).
async function layoutPage(page: string): Promise<LayoutPage> {
  if (!isLayoutPage(page)) throw new Error("That page has no sections to arrange.")
  if (isCustomPage(page) && !(await readPages()).some((p) => p.key === page)) throw new Error("That page was deleted.")
  return page
}

// Saves one section. Only the fields the section describes are kept, cleaned
// on the server (src/cms/normalize.ts), then every page shows them right away.
export async function saveSection(key: string, json: string): Promise<ActionResult<{ updatedAt: string }>> {
  await requireEditor()
  try {
    // Added sections keep the type and page they were created with.
    const current = await readSectionForEditing(key)
    if (!current) return { ok: false, error: "That section doesn’t exist." }
    const { def, block } = current
    const input = JSON.parse(json)
    const colors = cleanColors(def.fields, input?._colors)
    const data: Record<string, unknown> = {
      ...(block && { type: block.type, page: block.page }),
      ...cleanFields(def.fields, input),
      ...(Object.keys(colors).length && { _colors: colors }),
    }
    // Page addresses: valid and different, and the old ones remembered, so
    // they keep opening their page.
    if (key === "settings.pages") {
      const problem = slugProblem(data, await readPages())
      if (problem) return { ok: false, error: problem }
      data._previous = previousSlugs(current.value, data)
    }
    // A page on the site keeps its main heading, which publishing asks for.
    if (isHeaderKey(key) && !`${data.title ?? ""}${data.titleAccent ?? ""}`.trim()) {
      const page = (await readPages()).find((p) => p.key === pageOfHeader(key))
      if (page?.status === "published") return { ok: false, error: "This page is on the site, so it needs a heading." }
    }
    const [row] = await requireDb()
      .insert(content)
      .values({ key, data })
      .onConflictDoUpdate({ target: content.key, set: { data, updatedAt: sql`now()` } })
      .returning({ updatedAt: content.updatedAt })
    updateTag(CMS_TAG)
    return { ok: true, data: { updatedAt: row.updatedAt.toISOString() } }
  } catch (error) {
    return fail(error)
  }
}

// The section as it is now, for the "Edit on the page" view.
export async function loadSection(key: string): Promise<ActionResult<{ value: Record<string, unknown> }>> {
  await requireEditor()
  try {
    const current = await readSectionForEditing(key)
    if (!current) return { ok: false, error: "That section doesn’t exist." }
    return { ok: true, data: { value: current.value } }
  } catch (error) {
    return fail(error)
  }
}

// Removes the edits, so the section shows its original text again.
export async function resetSection(key: string): Promise<ActionResult<{ value: Record<string, unknown> }>> {
  await requireEditor()
  const def = findSection(key)
  if (!def) return { ok: false, error: "Added sections have no original to go back to." }
  try {
    // Back to /menu and /quote; every address used so far still opens its page.
    if (key === "settings.pages") {
      const current = await readSectionForEditing(key)
      const data = { ...DEFAULT_SLUGS, _previous: previousSlugs(current?.value ?? {}, DEFAULT_SLUGS) }
      await requireDb()
        .insert(content)
        .values({ key, data })
        .onConflictDoUpdate({ target: content.key, set: { data, updatedAt: sql`now()` } })
      updateTag(CMS_TAG)
      return { ok: true, data: { value: data } }
    }
    await requireDb().delete(content).where(eq(content.key, key))
    updateTag(CMS_TAG)
    return { ok: true, data: { value: def.defaults } }
  } catch (error) {
    return fail(error)
  }
}

// ---- Sections on a page: order, show/hide, add, delete ---------------------

type LayoutResult = ActionResult<{ items: LayoutItem[]; blocks: Record<string, { type: string; title: string }> }>

export async function loadLayout(page: string): Promise<LayoutResult> {
  await requireEditor()
  try {
    const { items, blocks } = await readLayoutForEditing(await layoutPage(page))
    return { ok: true, data: { items, blocks } }
  } catch (error) {
    return fail(error)
  }
}

async function writeLayout(page: LayoutPage, items: unknown) {
  const { blocks } = await readLayoutForEditing(page)
  const clean = normalizeLayout(page, items, Object.keys(blocks))
  await requireDb()
    .insert(content)
    .values({ key: layoutKey(page), data: { items: clean } })
    .onConflictDoUpdate({ target: content.key, set: { data: { items: clean }, updatedAt: sql`now()` } })
  updateTag(CMS_TAG)
  return clean
}

export async function saveLayout(page: string, items: LayoutItem[]): Promise<ActionResult<{ items: LayoutItem[] }>> {
  await requireEditor()
  try {
    return { ok: true, data: { items: await writeLayout(await layoutPage(page), items) } }
  } catch (error) {
    return fail(error)
  }
}

export async function setSectionVisible(page: string, id: string, visible: boolean): Promise<ActionResult<{ items: LayoutItem[] }>> {
  await requireEditor()
  try {
    const target = await layoutPage(page)
    const { items } = await readLayoutForEditing(target)
    const next = items.map((item) => (item.id === id ? (visible ? { id } : { id, hidden: true }) : item))
    return { ok: true, data: { items: await writeLayout(target, next) } }
  } catch (error) {
    return fail(error)
  }
}

// A new section from a template, hidden until the client shows it. On a page
// that's still a draft it shows right away: nobody else sees the page yet. It
// goes right after `afterId` (the page's first section puts it at the top).
export async function createBlock(page: string, type: string, afterId: string | null): Promise<ActionResult<{ id: string; items: LayoutItem[] }>> {
  await requireEditor()
  if (!isBlockType(type)) return { ok: false, error: "That kind of section doesn’t exist." }
  try {
    const target = await layoutPage(page)
    const draft = isCustomPage(target) && (await readPages()).find((p) => p.key === target)?.status === "draft"
    const id = `block.${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`
    await requireDb()
      .insert(content)
      .values({ key: id, data: { type, page: target, ...startingValues(type, target) } })
    const { items } = await readLayoutForEditing(target)
    const without = items.filter((item) => item.id !== id)
    const at = afterId === layoutOf(target).top ? 0 : afterId ? without.findIndex((item) => item.id === afterId) + 1 : without.length
    const next = [...without.slice(0, Math.max(0, at)), draft ? { id } : { id, hidden: true }, ...without.slice(Math.max(0, at))]
    return { ok: true, data: { id, items: await writeLayout(target, next) } }
  } catch (error) {
    return fail(error)
  }
}

export async function deleteBlock(id: string): Promise<ActionResult<null>> {
  await requireEditor()
  if (!isBlockKey(id)) return { ok: false, error: "Only added sections can be deleted. Built-in ones can be hidden." }
  try {
    const db = requireDb()
    const [row] = await db.select({ data: content.data }).from(content).where(eq(content.key, id)).limit(1)
    await db.delete(content).where(eq(content.key, id))
    const page = (row?.data as { page?: string } | undefined)?.page
    if (page && isLayoutPage(page)) {
      const { items } = await readLayoutForEditing(page)
      await writeLayout(page, items.filter((item) => item.id !== id))
    }
    updateTag(CMS_TAG)
    return { ok: true, data: null }
  } catch (error) {
    return fail(error)
  }
}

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
    updateTag(CMS_TAG)
    return { ok: true, data: { usedIn: [] } }
  } catch (error) {
    return fail(error)
  }
}
