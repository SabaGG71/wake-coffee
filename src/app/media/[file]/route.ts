import { MEDIA_WIDTHS, readUploadFile } from "@/cms/media"

// Serves photos uploaded in the editor: /media/<id>.webp (largest width) or
// /media/<id>.w640.webp (src/lib/image-loader.ts asks for these). An upload
// never changes under its id, so browsers and Vercel's CDN keep it a year.
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const match = /^([0-9a-f-]{36})(?:\.w(\d+))?\.webp$/.exec(file)
  if (!match) return new Response("Not found", { status: 404 })

  const requested = Number(match[2] ?? 2048)
  const width = MEDIA_WIDTHS.find((w) => w >= requested) ?? 2048
  const data = await readUploadFile(match[1], width).catch(() => null)
  if (!data) return new Response("Not found", { status: 404 })

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  })
}
