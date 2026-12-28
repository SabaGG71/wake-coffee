import library from "@/cms/library.json"

// Photos come from two places:
// - built-in files in public/photos, listed in src/cms/library.json by
//   scripts/images/variants.mjs (never read from disk at runtime: on Vercel,
//   public/ isn't there when a page re-renders after an edit);
// - photos uploaded in the editor, referenced as "media:<id>" and served from
//   the database by src/app/media/[file]/route.ts.
// Both come back as one URL that src/lib/image-loader.ts turns into a width.

export type LibraryFile = { name: string; file: string; width: number; height: number }

export const builtInPhotos: LibraryFile[] = library.photos

export const isUpload = (ref: string) => ref.startsWith("media:")

export function findPhoto(ref: string): string | null {
  if (!ref) return null
  if (isUpload(ref)) return `/media/${ref.slice("media:".length)}.webp`
  const photo = library.photos.find((p) => p.name === ref)
  return photo ? `/photos/${photo.file}` : null
}

export function findBrand(name: string): string | null {
  const file = library.brand.find((b) => b.name === name)
  return file ? `/brand/${file.file}` : null
}

// The photo cut to 1200 x 630 as a JPEG, for links shared in a text or a post
// (src/app/media/[file]/route.ts). Some apps still don't show WebP there.
export function shareImage(ref: string): string | null {
  return findPhoto(ref) ? `/media/${isUpload(ref) ? ref.slice("media:".length) : ref}.share.jpg` : null
}

// A photo in one of its saved widths (src/lib/image-loader.ts), for places next/image can't fill.
export function photoAt(ref: string, width: 384 | 640 | 828 | 1200 | 1600 | 2048): string | null {
  const src = findPhoto(ref)
  return src ? src.replace(/\.(webp|png|jpe?g)$/i, `.w${width}.webp`) : null
}

// A small preview for the editor.
export const thumbnail = (ref: string) => photoAt(ref, 384)
