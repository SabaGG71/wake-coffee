"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { LoaderCircleIcon } from "lucide-react"
import type { PublishCheck } from "@/cms/pages"
import type { CustomPage } from "@/cms/types"
import { setPagePublished } from "@/app/admin/page-actions"
import { cn } from "@/lib/utils"
import { reach } from "@/components/admin/reach"
import { btn } from "@/components/admin/ui"

// On a draft: what's left to do, and the button that puts the page on the site.
export function PublishCard({ page, name, check }: { page: CustomPage; name: string; check: PublishCheck }) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [pending, start] = useTransition()

  const publish = () => {
    if (check.notes.length && !window.confirm(`Publish “${name}” now? You can still finish the points on the list afterwards.`)) return
    start(async () => {
      setError("")
      const result = await reach(setPagePublished(page, true))
      if (!result.ok) return setError(result.error)
      router.refresh()
    })
  }

  return (
    <section aria-label="Publish" className="mb-6 flex flex-col gap-4 rounded-xl border border-[#ecd58c] bg-[#fdf7e1] px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div className="min-w-0">
        <h2 className="text-[0.9375rem] font-semibold text-ink">Only you can see this page</h2>
        {check.problem ? (
          <p className="mt-1 text-sm leading-relaxed text-[#b42318]">{check.problem}</p>
        ) : check.notes.length ? (
          <>
            <p className="mt-1 text-sm leading-relaxed text-slate">Worth doing before it goes live:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate marker:text-[#b08d1a]">
              {check.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-1 text-sm leading-relaxed text-slate">Everything is filled in. Publish it when you’re ready.</p>
        )}
        {error && (
          <p className="mt-2 text-sm text-[#b42318]" role="alert">
            {error}
          </p>
        )}
      </div>
      <button type="button" onClick={publish} disabled={pending || Boolean(check.problem)} className={cn(btn.base, btn.primary, "min-w-32 shrink-0 self-start")}>
        {pending ? (
          <>
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Publishing…
          </>
        ) : (
          "Publish page"
        )}
      </button>
    </section>
  )
}
