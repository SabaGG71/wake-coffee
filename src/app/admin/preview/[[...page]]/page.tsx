import { Suspense } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { requireEditor } from "@/cms/session"
import { SiteFrame } from "@/components/site/site-frame"
import { HomeBody, MenuBody, QuoteBody } from "@/components/page-bodies"

export const metadata: Metadata = { title: "Preview" }

// The site as "Edit on the page" shows it: the same pages, plus the hidden
// sections (marked), so they can be filled in before they go live.
const BODIES = { "": HomeBody, menu: MenuBody, quote: QuoteBody }

async function Preview({ params }: { params: Promise<{ page?: string[] }> }) {
  await requireEditor()
  const { page } = await params
  const key = (page ?? []).join("/")
  if (!(key in BODIES)) notFound()
  const Body = BODIES[key as keyof typeof BODIES]
  return (
    <SiteFrame>
      <Body preview />
    </SiteFrame>
  )
}

export default function PreviewPage({ params }: { params: Promise<{ page?: string[] }> }) {
  return (
    <Suspense>
      <Preview params={params} />
    </Suspense>
  )
}
