import Image from "next/image"
import { ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { findPhoto } from "@/lib/assets"
import type { ImageValue } from "@/cms/types"

type PhotoProps = {
  image: ImageValue
  // What the photo should show, on its empty place in the editor.
  label: string
  sizes: string
  preload?: boolean
  // In a small picture of the section: the smallest file will do.
  still?: boolean
  // The whole picture, uncropped: a logo.
  whole?: boolean
  // Zoomed in on the part to keep in view.
  close?: boolean
  tone?: "sand" | "tile"
  className?: string
  // "section:path" for the editor's "Edit on the page" view (src/cms/visual.ts).
  edit?: string
}

// That part ends up in the middle, or as near to it as the edge of the photo lets it.
const ZOOM = 2.1
const origin = (at: string) => `${Math.min(100, Math.max(0, (ZOOM * Number(at) - 50) / (ZOOM - 1)))}%`

export function Photo({ image, label, sizes, preload, still, whole, close, tone = "sand", className, edit }: PhotoProps) {
  const src = findPhoto(image.src)
  const [x, y] = (image.focus || "50 50").split(" ")

  return (
    <div className={cn("relative overflow-hidden", className)} data-cms={edit}>
      {src ? (
        <Image
          src={src}
          alt={image.alt}
          fill
          sizes={still ? "160px" : sizes}
          preload={preload && !still}
          className={whole ? "object-contain" : "object-cover"}
          style={{ objectPosition: `${x}% ${y}%`, ...(close && { scale: ZOOM, transformOrigin: `${origin(x)} ${origin(y)}` }) }}
        />
      ) : (
        <div
          className={cn(
            "on-light absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-slate/80",
            tone === "sand" ? "bg-sand" : "bg-tile",
          )}
        >
          <ImageIcon className="size-8 stroke-[1.5] in-data-live:hidden" aria-hidden />
          <span className="text-[15px] font-medium in-data-live:hidden">{label}</span>
        </div>
      )}
    </div>
  )
}
