import { readFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import { MEDIA_WIDTHS, readUploadFile } from "@/cms/media"
import { builtInPhotos } from "@/lib/assets"

// Serves photos uploaded in the editor: /media/<id>.webp (largest width) or
// /media/<id>.w640.webp (src/lib/image-loader.ts asks for these). Also the
// picture for shared links, /media/<id or built-in name>.share.jpg: any photo
// cut to 1200 x 630 around its main subject. A photo never changes under its
// name, so browsers and Vercel's CDN keep it a year.
const HEADERS = { "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" }
const notFound = () => new Response("Not found", { status: 404 })
const UPLOAD = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

// The built-in photos sit in public/, which Vercel serves itself and leaves
// out of the server's files, so next.config.ts adds this one width of each.
async function readBuiltIn(name: string) {
  const photo = builtInPhotos.find((p) => p.name === name)
  if (!photo) return null
  const file = photo.file.replace(/\.(webp|png|jpe?g)$/i, ".w1200.webp")
  return readFile(path.join(/* turbopackIgnore: true */ process.cwd(), "public", "photos", file))
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params

  const share = /^([\w-]+)\.share\.jpg$/.exec(file)
  if (share) {
    const photo = await (UPLOAD.test(share[1]) ? readUploadFile(share[1], 1200) : readBuiltIn(share[1])).catch(() => null)
    if (!photo) return notFound()
    const jpeg = await sharp(photo).resize(1200, 630, { fit: "cover", position: "attention" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
    return new Response(new Uint8Array(jpeg), { headers: { ...HEADERS, "Content-Type": "image/jpeg" } })
  }

  const match = /^([0-9a-f-]{36})(?:\.w(\d+))?\.webp$/.exec(file)
  if (!match) return notFound()
  const requested = Number(match[2] ?? 2048)
  const width = MEDIA_WIDTHS.find((w) => w >= requested) ?? 2048
  const data = await readUploadFile(match[1], width).catch(() => null)
  if (!data) return notFound()
  return new Response(new Uint8Array(data), { headers: { ...HEADERS, "Content-Type": "image/webp" } })
}
