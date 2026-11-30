import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { MenuJsonLd } from "@/components/menu/menu-json-ld"
import { MenuBody, QuoteBody } from "@/components/page-bodies"
import { getPaths, resolveSlug } from "@/cms/content"
import { pageMetadata } from "@/cms/seo"

// The menu and quote pages, at the addresses set in the editor (Site settings
// → Page addresses). An address a page had before still opens it, so old links
// keep working, and its canonical link names the page's address now, so Google
// moves to the new one. (Not a redirect: Next 16 caches a redirect from a page
// like this without its Location header, which leaves visitors stranded.)

type Props = { params: Promise<{ page: string }> }

// An address renamed after the build is first rendered when someone opens it,
// and the page waits for its data instead of needing a loading boundary.
export const instant = false

export async function generateStaticParams() {
  const paths = await getPaths()
  return [{ page: paths.menu.slice(1) }, { page: paths.quote.slice(1) }]
}

async function find(params: Props["params"]) {
  const slug = decodeURIComponent((await params).page)
  return (await resolveSlug(slug)) ?? (slug !== slug.toLowerCase() ? resolveSlug(slug.toLowerCase()) : null)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find(params)
  return found ? pageMetadata(found.page) : {}
}

export default async function SitePage({ params }: Props) {
  const found = await find(params)
  if (!found) notFound()
  if (found.page === "quote") return <QuoteBody />
  return (
    <>
      <MenuJsonLd />
      <MenuBody />
    </>
  )
}
