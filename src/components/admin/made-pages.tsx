"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { CopyIcon, FileTextIcon } from "lucide-react"
import type { PageInfo } from "@/cms/pages"
import { DeletePage } from "@/components/admin/delete-page"
import { PageCard } from "@/components/admin/page-card"
import { Badge } from "@/components/admin/ui"

type Made = Pick<PageInfo, "key" | "name" | "slug" | "status">

// The pages made in the editor, to open, copy or delete.
export function MadePages({ pages }: { pages: Made[] }) {
  // The ones deleted here leave the list at once, not when the server has sent
  // the new one.
  const [gone, setGone] = useState<Made[]>([])
  const last = gone.at(-1)
  const heading = useRef<HTMLHeadingElement>(null)
  const shown = pages.filter((page) => !gone.some(({ key }) => key === page.key))

  // The button that had the focus went with it.
  useEffect(() => {
    if (last) heading.current?.focus()
  }, [last])

  if (!shown.length && !last) return null
  return (
    <section className="mt-10" aria-labelledby="your-pages">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="your-pages" ref={heading} tabIndex={-1} className="font-heading text-[1.0625rem] font-semibold text-ink outline-none">
          Your pages
        </h2>
        <p role="status" className="text-sm text-teal-deep">
          {last && `“${last.name}” is deleted.`}
        </p>
      </div>
      {shown.length > 0 && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {shown.map((page) => (
            <PageCard
              key={page.key}
              href={`/admin/pages/${page.key}`}
              icon={FileTextIcon}
              title={page.name}
              badge={page.status === "published" ? <Badge tone="edited">Live</Badge> : <Badge tone="draft">Draft</Badge>}
              description={page.slug ? `/${page.slug}` : "No web address yet"}
              actions={
                <>
                  <Link
                    href={`/admin/pages/new?copy=${page.key}`}
                    aria-label={`Copy “${page.name}”`}
                    title="Copy"
                    className="inline-flex size-10 items-center justify-center rounded-lg text-slate transition-colors hover:bg-[#f0eee9] hover:text-ink focus-visible:outline-2 focus-visible:outline-teal"
                  >
                    <CopyIcon className="size-4" aria-hidden />
                  </Link>
                  <DeletePage page={page} onDeleted={() => setGone((before) => [...before, page])} />
                </>
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}
