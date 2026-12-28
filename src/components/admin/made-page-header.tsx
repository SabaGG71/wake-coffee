import Link from "next/link"
import { CopyIcon, ExternalLinkIcon } from "lucide-react"
import type { PageInfo } from "@/cms/pages"
import { cn } from "@/lib/utils"
import { DeletePage } from "@/components/admin/delete-page"
import { Badge, btn } from "@/components/admin/ui"

const TABS = [
  { key: "sections", label: "Sections", path: "" },
  { key: "settings", label: "Address and Google", path: "/settings" },
] as const

// The top of both screens of a page made in the editor: its name, whether it's
// live and where, the ways to open it, and the two screens.
export function MadePageHeader({ page, tab }: { page: PageInfo; tab: (typeof TABS)[number]["key"] }) {
  const draft = page.status === "draft"
  const base = `/admin/pages/${page.key}`
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading text-[1.625rem] leading-tight font-semibold tracking-[-0.01em] break-words text-ink">{page.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-slate">
            <Badge tone={draft ? "draft" : "edited"}>{draft ? "Draft" : "Published"}</Badge>
            <code className="max-w-full truncate rounded-md bg-white px-2 py-0.5 font-mono text-[0.8125rem] text-ink ring-1 ring-ink/10">/{page.slug}</code>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link href={`/admin/pages/new?copy=${page.key}`} className={cn(btn.base, btn.quiet)}>
            <CopyIcon className="size-4" aria-hidden /> Copy
          </Link>
          {/* The other screen has it at the end, with "Unpublish". */}
          {tab === "sections" && <DeletePage page={page} />}
          <a href={draft ? `/admin/preview/${page.key}` : `/${page.slug}`} target="_blank" rel="noopener noreferrer" className={cn(btn.base, btn.secondary)}>
            {draft ? "Preview" : "View page"} <ExternalLinkIcon className="size-4" aria-hidden />
          </a>
          <Link href={`/admin/visual?page=${encodeURIComponent(`/${page.key}`)}`} className={cn(btn.base, btn.primary)}>
            Edit on the page
          </Link>
        </div>
      </div>
      <nav aria-label="This page" className="mt-6 flex gap-6 border-b border-ink/10">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={base + t.path}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-[0.9375rem] font-medium transition-colors",
              tab === t.key ? "border-teal-deep text-teal-deep" : "border-transparent text-slate hover:text-ink",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
