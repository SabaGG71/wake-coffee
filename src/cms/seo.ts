import "server-only"
import type { Metadata } from "next"
import { getRows } from "@/cms/content"
import { headerKeyOf, isCustomPage } from "@/cms/layout"
import { pageDescription, pageTitle, toPageInfo } from "@/cms/pages"
import { headerOf, pathsOf, sectionOf } from "@/cms/rows"
import type { BuiltInPage, CustomPage } from "@/cms/types"
import { site } from "@/content/site"
import { shareImage } from "@/lib/assets"

// The photo a shared link shows unless a page has its own: the file
// src/app/opengraph-image.jpg. Next only adds that file to a page that sets no
// Open Graph data itself, and ours all do, so it's named here.
const SHARE_IMAGE = { src: "/opengraph-image.jpg", alt: "The Wake Mobile Café coffee truck serving at an outdoor event in New Jersey" }

function metadata(path: string, title: string, description: string, image: { src: string; alt: string }): Metadata {
  const images = [{ url: image.src, width: 1200, height: 630, alt: image.alt }]
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, locale: "en_US", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  }
}

// Title, description and shared photo for each page. For the home, menu and
// quote pages they come from Site settings → Google and sharing, for a page
// made in the editor from its own "Address and Google" screen.
export async function pageMetadata(page: BuiltInPage | CustomPage): Promise<Metadata> {
  const rows = await getRows()
  if (isCustomPage(page)) {
    const row = rows[page]
    if (!row) return {}
    const info = toPageInfo(page, row)
    const header = headerOf(rows, headerKeyOf(page))
    const photo = info.shareImage.src ? info.shareImage : header.photo
    const src = shareImage(photo.src)
    return {
      ...metadata(`/${info.slug}`, pageTitle(info), pageDescription(info, header.intro), src ? { src, alt: photo.alt } : SHARE_IMAGE),
      ...(info.noindex && { robots: { index: false, follow: true } }),
    }
  }
  const seo = sectionOf(rows, "settings.seo")
  return metadata(page === "home" ? "/" : pathsOf(rows)[page], seo[`${page}Title`], seo[`${page}Description`], SHARE_IMAGE)
}
