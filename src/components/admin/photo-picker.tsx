"use client"

import { useEffect, useRef, useState } from "react"
import { CheckIcon, LoaderCircleIcon, UploadIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { builtInPhotos, thumbnail } from "@/lib/assets"
import { listPhotos } from "@/app/admin/actions"
import type { MediaItem } from "@/cms/media"
import { moveWithArrows } from "@/components/admin/arrows"
import { reach } from "@/components/admin/reach"
import { uploadImage } from "@/components/admin/upload"
import { btn } from "@/components/admin/ui"

export type Picked = { src: string; alt?: string }

export function PhotoPicker({
  open,
  current,
  onClose,
  onPick,
}: {
  open: boolean
  current: string
  onClose: () => void
  onPick: (picked: Picked) => void
}) {
  const [tab, setTab] = useState<"uploads" | "library">("library")
  const [uploads, setUploads] = useState<MediaItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    reach(listPhotos()).then((r) => {
      if (r.ok) {
        setUploads(r.data)
        if (r.data.length) setTab((t) => (current.startsWith("media:") ? "uploads" : t))
      } else setError(r.error)
    })
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open, current, onClose])

  if (!open) return null

  const upload = async (files: FileList | File[]) => {
    const file = Array.from(files).find((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name))
    if (!file) return setError("That file isn’t a photo.")
    setBusy(true)
    setError("")
    try {
      const item = await uploadImage(file)
      setUploads((list) => [item, ...(list ?? [])])
      onPick({ src: `media:${item.id}`, alt: item.alt })
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload didn’t work. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const tile = (ref: string, src: string | null, label: string, alt?: string) => (
    <button
      key={ref}
      type="button"
      onClick={() => onPick({ src: ref, alt })}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-lg border-2 bg-[#f0eee9] transition-[border-color,transform] hover:-translate-y-0.5",
        current === ref ? "border-teal" : "border-transparent hover:border-teal/50",
      )}
      title={label}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      )}
      {current === ref && (
        <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-teal text-white shadow">
          <CheckIcon className="size-3.5" aria-hidden />
        </span>
      )}
      <span className="sr-only">{label}</span>
    </button>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Choose a photo">
      <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Close" onClick={onClose} />
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (e.dataTransfer.files.length) upload(e.dataTransfer.files)
        }}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="font-heading text-[1.0625rem] font-semibold text-ink">Choose a photo</h2>
          <button type="button" onClick={onClose} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-[#f0eee9]" aria-label="Close">
            <XIcon className="size-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-5 py-3">
          <div className="inline-flex rounded-lg bg-[#f0eee9] p-1 text-sm font-medium" role="tablist" aria-label="Where from" onKeyDown={moveWithArrows}>
            {(
              [
                ["library", `Wake photos (${builtInPhotos.length})`],
                ["uploads", `Your uploads${uploads ? ` (${uploads.length})` : ""}`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                tabIndex={tab === key ? 0 : -1}
                onClick={() => setTab(key)}
                className={cn("rounded-md px-3 py-1.5 transition-colors", tab === key ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink")}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={cn(btn.base, btn.primary, "h-9")}>
            {busy ? <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> : <UploadIcon className="size-4" aria-hidden />}
            {busy ? "Uploading…" : "Upload a photo"}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*,.heic,.heif"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) upload(e.target.files)
              e.target.value = ""
            }}
          />
        </div>

        {error && <p className="mx-5 mt-3 rounded-lg bg-[#fef3f2] px-3.5 py-2.5 text-sm text-[#b42318]">{error}</p>}

        <div className="relative min-h-[18rem] overflow-y-auto overscroll-contain p-5">
          {dragging && (
            <div className="pointer-events-none absolute inset-3 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-teal bg-mint/80 text-sm font-semibold text-teal-deep">
              Drop the photo to upload it
            </div>
          )}
          {tab === "library" ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {builtInPhotos.map((p) => tile(p.name, thumbnail(p.name), p.name.replace(/-/g, " ")))}
            </div>
          ) : uploads === null ? (
            <div className="flex h-48 items-center justify-center text-sm text-slate">
              <LoaderCircleIcon className="mr-2 size-4 animate-spin" aria-hidden /> Loading your photos…
            </div>
          ) : uploads.length ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {uploads.map((u) => tile(`media:${u.id}`, thumbnail(`media:${u.id}`), u.alt || u.name, u.alt))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex h-48 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/15 text-sm text-slate hover:border-teal hover:text-teal-deep"
            >
              <UploadIcon className="size-6" aria-hidden />
              No uploads yet. Click here or drop a photo to upload one.
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
