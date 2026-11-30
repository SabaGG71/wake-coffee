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

// A small preview URL for the editor (the 384px width).
export function thumbnail(ref: string): string | null {
  const src = findPhoto(ref)
  return src ? src.replace(/\.(webp|png|jpe?g)$/i, ".w384.webp") : null
}
