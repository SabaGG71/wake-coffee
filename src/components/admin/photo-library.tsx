"use client"

import { useRef, useState } from "react"
import { CheckIcon, LoaderCircleIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { builtInPhotos, thumbnail } from "@/lib/assets"
import { deletePhoto, updatePhotoAlt } from "@/app/admin/actions"
import type { MediaItem } from "@/cms/media"
import { reach } from "@/components/admin/reach"
import { uploadImage } from "@/components/admin/upload"
import { Card, btn, timeAgo } from "@/components/admin/ui"

function UploadCard({ item, onRemoved }: { item: MediaItem; onRemoved: () => void }) {
  const [alt, setAlt] = useState(item.alt)
  const [savedAlt, setSavedAlt] = useState(item.alt)
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle")
  const [deleting, setDeleting] = useState(false)

  const saveAlt = async () => {
    if (alt === savedAlt) return
    setState("saving")
    const r = await reach(updatePhotoAlt(item.id, alt))
    if (r.ok) {
      setSavedAlt(alt)
      setState("saved")
      setTimeout(() => setState("idle"), 1500)
    } else setState("idle")
  }

  const remove = async () => {
    if (!window.confirm("Delete this photo?")) return
    setDeleting(true)
    let r = await reach(deletePhoto(item.id))
    if (r.ok && r.data.usedIn.length) {
      const where = r.data.usedIn.join(", ")
      if (!window.confirm(`This photo is used in: ${where}. Those places will have no photo until you pick a new one. Delete it anyway?`)) {
        setDeleting(false)
        return
      }
      r = await reach(deletePhoto(item.id, true))
    }
    if (r.ok) onRemoved()
    else {
      window.alert(r.error)
      setDeleting(false)
    }
  }

  return (
    <Card className={cn("overflow-hidden", deleting && "opacity-50")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumbnail(`media:${item.id}`) ?? ""} alt="" loading="lazy" className="aspect-[4/3] w-full bg-[#f0eee9] object-cover" />
      <div className="space-y-2 p-3">
        <label className="block text-xs font-medium text-slate" htmlFor={`alt-${item.id}`}>
          What the photo shows
        </label>
        <textarea
          id={`alt-${item.id}`}
          rows={2}
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          onBlur={saveAlt}
          placeholder="Describe the photo"
          className="w-full resize-none rounded-md border border-ink/15 px-2.5 py-1.5 text-sm leading-relaxed outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
        />
        <div className="flex items-center justify-between gap-2 text-xs text-slate">
          <span>
            {state === "saving" ? "Saving…" : state === "saved" ? (
              <span className="inline-flex items-center gap-1 text-teal-deep">
                <CheckIcon className="size-3.5" aria-hidden /> Saved
              </span>
            ) : (
              `${item.width}×${item.height} · ${timeAgo(item.createdAt)}`
            )}
          </span>
          <button type="button" onClick={remove} disabled={deleting} className="inline-flex size-8 items-center justify-center rounded-md hover:bg-[#fef3f2] hover:text-[#b42318]" aria-label="Delete this photo">
            <Trash2Icon className="size-4" />
          </button>
        </div>
      </div>
    </Card>
  )
}

export function PhotoLibrary({ initial }: { initial: MediaItem[] }) {
  const [items, setItems] = useState(initial)
  const [busy, setBusy] = useState(0)
  const [error, setError] = useState("")
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name))
    if (!list.length) return setError("Those files aren’t photos.")
    setError("")
    setBusy(list.length)
    for (const file of list) {
      try {
        const item = await uploadImage(file)
        setItems((current) => [item, ...current])
      } catch (e) {
        setError(e instanceof Error ? e.message : "An upload didn’t work.")
      }
      setBusy((n) => n - 1)
    }
  }

  return (
    <div className="space-y-10">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          upload(e.dataTransfer.files)
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging ? "border-teal bg-mint/60" : "border-ink/15 bg-white",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-mint text-teal-deep">
          {busy ? <LoaderCircleIcon className="size-5 animate-spin" aria-hidden /> : <UploadIcon className="size-5" aria-hidden />}
        </span>
        <div>
          <p className="text-[0.9375rem] font-medium text-ink">{busy ? `Uploading ${busy} photo${busy === 1 ? "" : "s"}…` : "Drop photos here to upload them"}</p>
          <p className="mt-1 text-sm text-slate">JPG, PNG, WebP or iPhone photos. They’re resized and turned the right way up automatically.</p>
        </div>
        <button type="button" disabled={busy > 0} onClick={() => input.current?.click()} className={cn(btn.base, btn.primary)}>
          Choose photos
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) upload(e.target.files)
            e.target.value = ""
          }}
        />
        {error && <p className="rounded-lg bg-[#fef3f2] px-3.5 py-2 text-sm text-[#b42318]">{error}</p>}
      </div>

      <section>
        <h2 className="font-heading text-[1.0625rem] font-semibold text-ink">Your uploads</h2>
        <p className="mt-1 text-sm text-slate">Use them in any part of the site with “Change photo”.</p>
        {items.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <UploadCard key={item.id} item={item} onRemoved={() => setItems((current) => current.filter((x) => x.id !== item.id))} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-ink/15 px-4 py-8 text-center text-sm text-slate">No uploads yet.</p>
        )}
      </section>

      <section>
        <h2 className="font-heading text-[1.0625rem] font-semibold text-ink">Wake photos</h2>
        <p className="mt-1 text-sm text-slate">The photos the site came with. They can’t be deleted, but every part of the site can swap them out.</p>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {builtInPhotos.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.name} src={thumbnail(p.name) ?? ""} alt={p.name.replace(/-/g, " ")} loading="lazy" className="aspect-square w-full rounded-lg bg-[#f0eee9] object-cover" />
          ))}
        </div>
      </section>
    </div>
  )
}
