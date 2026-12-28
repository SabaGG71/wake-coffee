import Image from "next/image"
import { ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { findPhoto } from "@/lib/assets"
import type { ImageValue } from "@/cms/types"

type PhotoProps = {
  image: ImageValue
  // What the photo should show, on the placeholder until there is one.
  label: string
  sizes: string
  preload?: boolean
  // In a small picture of the section: the smallest file will do.
  still?: boolean
  // The whole picture, uncropped: a logo.
  whole?: boolean
  tone?: "sand" | "tile"
  className?: string
  // "section:path" for the editor's "Edit on the page" view (src/cms/visual.ts).
  edit?: string
}

export function Photo({ image, label, sizes, preload, still, whole, tone = "sand", className, edit }: PhotoProps) {
  const src = findPhoto(image.src)
  const [x, y] = (image.focus ?? "").split(" ")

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
          style={y ? { objectPosition: `${x}% ${y}%` } : undefined}
        />
      ) : (
        <div
          className={cn(
            "on-light absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-slate/80",
            tone === "sand" ? "bg-sand" : "bg-tile",
          )}
        >
          <ImageIcon className="size-8 stroke-[1.5]" aria-hidden />
          <span className="text-[15px] font-medium">{label}</span>
        </div>
      )}
    </div>
  )
}
