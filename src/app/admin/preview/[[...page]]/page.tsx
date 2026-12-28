import { Suspense } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { getCustomPage } from "@/cms/content"
import { isCustomPage } from "@/cms/layout"
import { requireEditor } from "@/cms/session"
import { PreviewReady } from "@/components/admin/preview-ready"
import { SiteFrame } from "@/components/site/site-frame"
import { CustomBody, HomeBody, MenuBody, QuoteBody } from "@/components/page-bodies"

export const metadata: Metadata = { title: "Preview" }

// The site as "Edit on the page" shows it: the same pages, plus the hidden
// sections (marked), so they can be filled in before they go live. A page made
// in the editor is here from the start, under its key (page.1a2b3c4d), so a
// draft can be seen before it's published.
const BODIES = { "": HomeBody, menu: MenuBody, quote: QuoteBody }

async function bodyOf(key: string) {
  if (isCustomPage(key)) return (await getCustomPage(key)) && <CustomBody page={key} preview />
  if (!Object.hasOwn(BODIES, key)) return null
  const Body = BODIES[key as keyof typeof BODIES]
  return <Body preview />
}

async function Preview({ params }: { params: Promise<{ page?: string[] }> }) {
  await requireEditor()
  const { page } = await params
  const body = await bodyOf((page ?? []).join("/"))
  if (!body) notFound()
  return (
    <>
      <SiteFrame>{body}</SiteFrame>
      <PreviewReady />
    </>
  )
}

export default function PreviewPage({ params }: { params: Promise<{ page?: string[] }> }) {
  return (
    <Suspense>
      <Preview params={params} />
    </Suspense>
  )
}
