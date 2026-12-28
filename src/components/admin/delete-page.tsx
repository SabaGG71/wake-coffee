"use client"

import { useRouter } from "next/navigation"
import { useCallback, useState, useTransition } from "react"
import { Trash2Icon } from "lucide-react"
import { deletePage } from "@/app/admin/page-actions"
import type { PageInfo } from "@/cms/pages"
import { Dialog } from "@/components/admin/dialog"
import { reach } from "@/components/admin/reach"
import { btn } from "@/components/admin/ui"
import { cn } from "@/lib/utils"

type Props = {
  page: Pick<PageInfo, "key" | "name" | "slug" | "status">
  // In a list of pages: only an icon, and the list hears about it. Without it,
  // a deleted page leads back to the Overview.
  onDeleted?: () => void
}

// Deletes a page made in the editor with everything on it, after asking.
export function DeletePage({ page, onDeleted }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [pending, start] = useTransition()
  const close = useCallback(() => setOpen(false), [])

  const remove = () =>
    start(async () => {
      const result = await reach(deletePage(page.key))
      if (!result.ok) return setError(result.error)
      if (onDeleted) onDeleted()
      else router.push("/admin")
      router.refresh()
    })

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("")
          setOpen(true)
        }}
        aria-label={onDeleted && `Delete “${page.name}”`}
        title={onDeleted && "Delete"}
        className={onDeleted ? "inline-flex size-10 items-center justify-center rounded-lg text-slate transition-colors hover:bg-[#fef3f2] hover:text-[#b42318] focus-visible:outline-2 focus-visible:outline-teal" : cn(btn.base, btn.danger)}
      >
        <Trash2Icon className="size-4" aria-hidden />
        {!onDeleted && "Delete page"}
      </button>
      <Dialog open={open} title={`Delete “${page.name}”?`} onClose={close} className="sm:w-[28rem]">
        <div className="p-5">
          <div className="space-y-3 text-[0.9375rem] leading-relaxed text-slate">
            {page.status === "published" && (
              <p>
                It’s on the site now. <span className="font-medium break-all text-ink">/{page.slug}</span> stops working right away, and buttons that open it go to the quote page instead.
              </p>
            )}
            <p>The page goes for good, with every section on it. Photos you uploaded stay in Photos.</p>
          </div>
          {error && (
            <p role="alert" className="mt-4 text-sm text-[#b42318]">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={close} disabled={pending} className={cn(btn.base, btn.secondary)}>
              Keep it
            </button>
            <button type="button" onClick={remove} disabled={pending} className={cn(btn.base, "bg-[#b42318] text-white hover:bg-[#912018]")}>
              {pending ? "Deleting…" : "Delete it"}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  )
}
