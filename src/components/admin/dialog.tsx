"use client"

import { useLayoutEffect, useRef } from "react"
import { XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

// A window over the editor. The browser keeps the focus inside it, closes it
// with Escape, and gives the focus back.
export function Dialog({
  open,
  title,
  line,
  className,
  onClose,
  children,
}: {
  open: boolean
  title: string
  line?: string
  className?: string
  onClose: () => void
  children: React.ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  // Next keeps the screen you leave in the background, as it was. A window still
  // open there would lock the one you're on, so it closes on the way out.
  useLayoutEffect(() => {
    if (!open) return
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn("mx-auto mt-auto w-full max-w-none overflow-hidden rounded-t-2xl bg-white text-ink shadow-2xl backdrop:bg-[#00101b]/40 sm:my-auto sm:rounded-2xl", className)}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-ink/10 px-5 py-4">
            <div>
              <h2 className="font-heading text-[1.0625rem] font-semibold">{title}</h2>
              {line && <p className="mt-0.5 text-sm text-slate">{line}</p>}
            </div>
            <button type="button" onClick={onClose} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#f0eee9]" aria-label="Close">
              <XIcon className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
