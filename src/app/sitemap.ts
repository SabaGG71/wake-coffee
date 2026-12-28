import type { MetadataRoute } from "next"
import { getPaths, getPublishedPages } from "@/cms/content"
import { absolute } from "@/lib/site-url"

// Every page Google should know about. A page made in the editor joins when
// it's published and leaves when it isn't, or is set to stay out of Google.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [paths, pages] = await Promise.all([getPaths(), getPublishedPages()])
  return ["/", paths.menu, paths.quote, ...pages.filter((page) => !page.noindex).map((page) => `/${page.slug}`)].map((path) => ({
    url: absolute(path),
  }))
}
