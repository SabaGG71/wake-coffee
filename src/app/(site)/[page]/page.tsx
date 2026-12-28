import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { PageJsonLd } from "@/components/json-ld"
import { MenuJsonLd } from "@/components/menu/menu-json-ld"
import { PageView } from "@/components/page-view"
import { getRows } from "@/cms/content"
import { isCustomPage } from "@/cms/layout"
import { pageAt, pathsOf, publishedPagesOf } from "@/cms/rows"
import { pageMetadata } from "@/cms/seo"

// Every page but the home page, at the address set in the editor: the menu and
// quote pages (Site settings → Page addresses) and the published pages made
// there. An address a page had before still opens it, so old links keep
// working, and its canonical link names the page's address now, so Google
// moves to the new one. (Not a redirect: Next 16 caches a redirect from a page
// like this without its Location header, which leaves visitors stranded.)

type Props = { params: Promise<{ page: string }> }

// An address added or renamed after the build is first rendered when someone
// opens it, and the page waits for its data instead of needing a loading
// boundary.
export const instant = false

export async function generateStaticParams() {
  const rows = await getRows()
  const { menu, quote } = pathsOf(rows)
  return [menu, quote, ...publishedPagesOf(rows).map((page) => `/${page.slug}`)].map((path) => ({ page: path.slice(1) }))
}

async function find(params: Props["params"]) {
  const slug = decodeURIComponent((await params).page)
  const rows = await getRows()
  return pageAt(rows, slug) ?? pageAt(rows, slug.toLowerCase())
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await find(params)
  return page ? pageMetadata(page) : {}
}

export default async function SitePage({ params }: Props) {
  const page = await find(params)
  if (!page) notFound()
  const rows = await getRows()
  return (
    <>
      {page === "menu" && <MenuJsonLd rows={rows} />}
      {isCustomPage(page) && <PageJsonLd rows={rows} page={page} />}
      <PageView rows={rows} page={page} />
    </>
  )
}
