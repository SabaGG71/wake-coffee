"use client"

import { useEffect } from "react"
import { GridIcon, HelpCircleIcon, ImageIcon, ListIcon, LoaderCircleIcon, MegaphoneIcon, MousePointerClickIcon, XIcon } from "lucide-react"
import { BLOCK_TYPES, type BlockTypeKey } from "@/cms/blocks"

const ICONS = {
  image: ImageIcon,
  megaphone: MegaphoneIcon,
  grid: GridIcon,
  list: ListIcon,
  help: HelpCircleIcon,
  mouse: MousePointerClickIcon,
}

// The templates a new section can start from.
export function SectionTypes({
  open,
  busy,
  draft,
  onClose,
  onPick,
}: {
  open: boolean
  busy?: boolean
  // On a page that isn't published yet there's no need to start hidden.
  draft?: boolean
  onClose: () => void
  onPick: (type: BlockTypeKey) => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Add a section">
      <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Close" onClick={onClose} />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <div>
            <h2 className="font-heading text-[1.0625rem] font-semibold text-ink">Add a section</h2>
            <p className="mt-0.5 text-sm text-slate">
              {draft ? "The page is a draft, so only you see it for now." : "It starts hidden, so you can fill it in before anyone sees it."}
            </p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-[#f0eee9]" aria-label="Close">
            <XIcon className="size-5" />
          </button>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          {(Object.keys(BLOCK_TYPES) as BlockTypeKey[]).map((type) => {
            const t = BLOCK_TYPES[type]
            const Icon = ICONS[t.icon]
            return (
              <button
                key={type}
                type="button"
                disabled={busy}
                onClick={() => onPick(type)}
                className="flex items-start gap-3.5 rounded-xl border border-ink/10 p-4 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-teal/50 hover:shadow-[0_6px_18px_-8px_rgba(0,16,27,0.2)] disabled:opacity-50"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-[0.9375rem] font-semibold text-ink">{t.label}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-slate">{t.description}</span>
                </span>
              </button>
            )
          })}
        </div>
        {busy && (
          <p className="flex items-center gap-2 border-t border-ink/10 px-5 py-3 text-sm text-slate">
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Adding the section…
          </p>
        )}
      </div>
    </div>
  )
}
