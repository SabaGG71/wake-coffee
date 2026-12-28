import type { MetadataRoute } from "next"
import { getRows } from "@/cms/content"
import { pathsOf, publishedPagesOf } from "@/cms/rows"
import { absolute } from "@/lib/site-url"

// Every page Google should know about. A page made in the editor joins when
// it's published and leaves when it isn't, or is set to stay out of Google.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await getRows()
  const paths = pathsOf(rows)
  const made = publishedPagesOf(rows).filter((page) => !page.noindex)
  return ["/", paths.menu, paths.quote, ...made.map((page) => `/${page.slug}`)].map((path) => ({ url: absolute(path) }))
}
