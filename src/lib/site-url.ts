import { site } from "@/content/site"

// The site's own address, for the sitemap, robots.txt and structured data,
// which need whole URLs. `site.url` wins when it's set. Otherwise Vercel tells
// us: the project's domain once one is connected, its vercel.app address until
// then. A new domain is picked up by the next deployment.
export function siteUrl() {
  if (site.url) return site.url.replace(/\/+$/, "")
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return domain ? `https://${domain}` : "http://localhost:3000"
}

export const absolute = (path: string) => new URL(path, siteUrl()).toString()
