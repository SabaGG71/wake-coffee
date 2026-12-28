import { Suspense } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { LivePage } from "@/components/admin/live-page"
import { readRows } from "@/cms/content"
import { isCustomPage, type LayoutPage } from "@/cms/layout"
import { requireEditor } from "@/cms/session"

export const metadata: Metadata = { title: "Preview" }

// The site as "Edit on the page" shows it: the same pages, plus the hidden
// sections (marked), so they can be filled in before they go live. A page made
// in the editor is here from the start, under its key (page.1a2b3c4d), so a
// draft can be seen before it's published.
const PAGES: Record<string, LayoutPage> = { "": "home", menu: "menu", quote: "quote" }

async function Preview({ params }: { params: Promise<{ page?: string[] }> }) {
  await requireEditor()
  const key = ((await params).page ?? []).join("/")
  const rows = await readRows()
  const page = isCustomPage(key) ? (rows[key] ? key : null) : Object.hasOwn(PAGES, key) ? PAGES[key] : null
  if (!page) notFound()
  return <LivePage rows={rows} page={page} />
}

export default function PreviewPage({ params }: { params: Promise<{ page?: string[] }> }) {
  return (
    <Suspense>
      <Preview params={params} />
    </Suspense>
  )
}
