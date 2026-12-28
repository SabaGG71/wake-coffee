import "server-only"
import sharp from "sharp"
import { and, desc, eq, sql } from "drizzle-orm"
import { requireDb } from "@/db"
import { content, media, mediaFiles } from "@/db/schema"

// The same widths as the built-in photos (scripts/images/variants.mjs), so
// src/lib/image-loader.ts treats uploads and built-ins alike.
export const MEDIA_WIDTHS = [384, 640, 828, 1200, 1600, 2048]
const MAX_INPUT = 25 * 1024 * 1024

export type MediaItem = {
  id: string
  name: string
  alt: string
  width: number
  height: number
  bytes: number
  createdAt: string
}

const toItem = (row: typeof media.$inferSelect): MediaItem => ({
  id: row.id,
  name: row.name,
  alt: row.alt,
  width: row.width,
  height: row.height,
  bytes: row.bytes,
  createdAt: row.createdAt.toISOString(),
})

export async function saveUpload(file: File, alt = ""): Promise<MediaItem> {
  if (!file.type.startsWith("image/")) throw new Error("That file isn’t a photo.")
  if (file.size > MAX_INPUT) throw new Error("That photo is too large.")
  const input = Buffer.from(await file.arrayBuffer())

  // rotate() turns the photo upright from its camera data before anything else.
  const upright = await sharp(input, { failOn: "none" }).rotate().webp({ quality: 90 }).toBuffer()
  const meta = await sharp(upright).metadata()
  if (!meta.width || !meta.height) throw new Error("That photo couldn’t be read.")

  const id = crypto.randomUUID()
  const variants = await Promise.all(
    MEDIA_WIDTHS.map(async (w) => ({
      width: w,
      data: await sharp(upright)
        .resize({ width: Math.min(w, meta.width!), withoutEnlargement: true })
        .webp({ quality: 80, effort: 5 })
        .toBuffer(),
    })),
  )

  const db = requireDb()
  const name = file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 120) || "Photo"
  const [row] = await db
    .insert(media)
    .values({
      id,
      name,
      alt: alt.slice(0, 300),
      width: meta.width,
      height: meta.height,
      bytes: variants.at(-1)!.data.length,
    })
    .returning()
  // One insert per width keeps every request well under the database's size limit.
  for (const v of variants) await db.insert(mediaFiles).values({ mediaId: id, width: v.width, data: v.data })
  return toItem(row)
}

export async function listUploads(): Promise<MediaItem[]> {
  const rows = await requireDb().select().from(media).orderBy(desc(media.createdAt))
  return rows.map(toItem)
}

export async function updateUploadAlt(id: string, alt: string) {
  await requireDb().update(media).set({ alt: alt.slice(0, 300) }).where(eq(media.id, id))
}

// Which sections use a photo, so the editor can warn before deleting it.
export async function uploadUsage(id: string): Promise<string[]> {
  const rows = await requireDb()
    .select({ key: content.key })
    .from(content)
    // In a photo field, or by its address in a section's own code.
    .where(sql`${content.data}::text like ${`%${id}%`}`)
  return rows.map((r) => r.key)
}

export async function deleteUpload(id: string) {
  await requireDb().delete(media).where(eq(media.id, id))
}

export async function readUploadFile(id: string, width: number) {
  const db = requireDb()
  const [row] = await db
    .select({ data: mediaFiles.data })
    .from(mediaFiles)
    .where(and(eq(mediaFiles.mediaId, id), eq(mediaFiles.width, width)))
    .limit(1)
  return row?.data ?? null
}
