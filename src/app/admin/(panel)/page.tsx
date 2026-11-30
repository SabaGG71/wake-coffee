import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRightIcon, HomeIcon, ImageIcon, MousePointerClickIcon, ReceiptTextIcon, SettingsIcon, UtensilsIcon } from "lucide-react"
import { listEdits } from "@/cms/content"
import { listUploads } from "@/cms/media"
import { SECTIONS } from "@/cms/sections"
import { PAGES, type PageKey } from "@/cms/types"
import { db } from "@/db"
import { Card, PageHeader, btn, timeAgo } from "@/components/admin/ui"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Overview" }

const ICONS: Record<PageKey, typeof HomeIcon> = {
  home: HomeIcon,
  menu: UtensilsIcon,
  quote: ReceiptTextIcon,
  settings: SettingsIcon,
}

export default async function Overview() {
  const [edits, uploads] = db ? await Promise.all([listEdits(), listUploads()]) : [[], []]
  const editedKeys = new Set(edits.map((e) => e.key))

  return (
    <>
      <PageHeader
        title="Overview"
        description="Pick a page to change its text or photos. When you press Save, the change is on the live site within a few seconds."
      />

      {!db && (
        <Card className="mb-8 border-[#fedf89] bg-[#fffaeb] p-5 text-[0.9375rem] text-[#93370d]">
          The database isn’t connected (DATABASE_URL is missing), so changes can’t be saved yet.
        </Card>
      )}

      {/* The quickest way in: the real page, click and type. */}
      <Card className="mb-6 flex flex-col gap-5 border-teal/30 bg-[linear-gradient(135deg,#ffffff_55%,#e3f6f4)] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-teal-deep text-white">
            <MousePointerClickIcon className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-heading text-[1.0625rem] font-semibold text-ink">Edit on the page</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate">
              Open the site as visitors see it. Click any text and type, click a photo to swap it, then press Save.
            </p>
          </div>
        </div>
        <Link href="/admin/visual" className={cn(btn.base, btn.primary, "shrink-0")}>
          Open the page editor
        </Link>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {PAGES.map((page) => {
          const sections = SECTIONS.filter((s) => s.page === page.key)
          const edited = sections.filter((s) => editedKeys.has(s.key)).length
          const Icon = ICONS[page.key]
          return (
            <Link key={page.key} href={`/admin/pages/${page.key}`} className="group">
              <Card className="flex h-full items-start gap-4 p-5 transition-[border-color,box-shadow] group-hover:border-teal/40 group-hover:shadow-[0_4px_16px_-6px_rgba(0,16,27,0.12)]">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-heading text-[1.0625rem] font-semibold text-ink">{page.title}</span>
                    <ArrowRightIcon className="size-4 text-slate/50 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-deep" aria-hidden />
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate">{page.description}</span>
                  <span className="mt-3 block text-xs text-slate/80">
                    {sections.length} parts{edited > 0 && ` · ${edited} changed`}
                  </span>
                </span>
              </Card>
            </Link>
          )
        })}
        <Link href="/admin/photos" className="group">
          <Card className="flex h-full items-start gap-4 p-5 transition-[border-color,box-shadow] group-hover:border-teal/40 group-hover:shadow-[0_4px_16px_-6px_rgba(0,16,27,0.12)]">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
              <ImageIcon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-3">
                <span className="font-heading text-[1.0625rem] font-semibold text-ink">Photos</span>
                <ArrowRightIcon className="size-4 text-slate/50 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-deep" aria-hidden />
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-slate">
                Upload new photos and write what each one shows.
              </span>
              <span className="mt-3 block text-xs text-slate/80">
                {uploads.length ? `${uploads.length} uploaded` : "No uploads yet"}
              </span>
            </span>
          </Card>
        </Link>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="border-b border-ink/10 px-5 py-4 font-heading text-[0.9375rem] font-semibold text-ink">
            Recent changes
          </h2>
          {edits.length ? (
            <ul className="divide-y divide-ink/[0.07]">
              {edits.slice(0, 6).map((edit) => {
                const page = PAGES.find((p) => p.key === edit.page)!
                return (
                  <li key={edit.key}>
                    <Link href={`/admin/edit/${edit.key}`} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#faf9f6]">
                      <span className="min-w-0">
                        <span className="block truncate text-[0.9375rem] font-medium text-ink">{edit.title}</span>
                        <span className="block text-xs text-slate">{page.title}</span>
                      </span>
                      <span className="shrink-0 text-xs text-slate">{timeAgo(edit.updatedAt)}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-slate">Nothing changed yet. Everything shows the original text.</p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-heading text-[0.9375rem] font-semibold text-ink">How it works</h2>
          <ol className="mt-4 space-y-3.5 text-sm leading-relaxed text-slate">
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-semibold text-teal-deep">1</span>
              Open a page and pick the part you want to change. You can also move, hide or add sections there.
            </li>
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-semibold text-teal-deep">2</span>
              Edit the text or swap a photo. Select words to make them bold or a link.
            </li>
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-semibold text-teal-deep">3</span>
              Press Save. “Reset to original” always brings back the first version.
            </li>
          </ol>
        </Card>
      </div>
    </>
  )
}
