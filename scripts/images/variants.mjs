// Every photo and brand file the site shows through next/image, in a few
// widths of its own, so pages never need Vercel's image optimizer (the Hobby
// account's quota ran out on 2026-11-20 and every /_next/image request came
// back 402). Writes <name>.w<width>.webp beside each file, never wider than the
// file itself; src/lib/image-loader.ts picks the right one.
//
// It also writes src/cms/library.json: the list of built-in photos the site
// and the editor's photo library read, so nothing has to look at the disk at
// runtime (on Vercel, public/ isn't there when a page re-renders after an edit).
//
// Run after adding or changing a photo: node scripts/images/variants.mjs
import { readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import sharp from "sharp"

export const WIDTHS = [384, 640, 828, 1200, 1600, 2048]
const ROOT = "public"
const DIRS = ["photos", "brand"]
const SKIP = /\.w\d+\.webp$/i

const library = { photos: [], brand: [] }
let made = 0
for (const dir of DIRS) {
  for (const name of readdirSync(join(ROOT, dir)).sort()) {
    if (!/\.(webp|png|jpe?g)$/i.test(name) || SKIP.test(name)) continue
    const file = join(ROOT, dir, name)
    const { width, height } = await sharp(file).metadata()
    library[dir].push({ name: name.replace(/\.(webp|png|jpe?g)$/i, ""), file: name, width, height })
    for (const w of WIDTHS) {
      const out = file.replace(/\.(webp|png|jpe?g)$/i, `.w${w}.webp`)
      await sharp(file)
        .resize({ width: Math.min(w, width), withoutEnlargement: true })
        .webp({ quality: 80, effort: 5, alphaQuality: 90 })
        .toFile(out)
      made++
    }
  }
}
writeFileSync("src/cms/library.json", JSON.stringify(library, null, 2) + "\n")
console.log(`${made} files, ${library.photos.length} photos, ${library.brand.length} brand files`)
