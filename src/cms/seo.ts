import "server-only"
import type { Metadata } from "next"
import { getPaths, getSection } from "@/cms/content"
import { site } from "@/content/site"

// Title and description for each page, from Site settings → Google and sharing.
export async function pageMetadata(page: "home" | "menu" | "quote"): Promise<Metadata> {
  const [seo, paths] = await Promise.all([getSection("settings.seo"), getPaths()])
  const title = seo[`${page}Title`]
  const description = seo[`${page}Description`]
  const path = page === "home" ? "/" : paths[page]
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, locale: "en_US", title, description },
    twitter: { card: "summary_large_image", title, description },
  }
}

// Contact details with the phone link worked out from the number as typed.
export async function getContact() {
  const c = await getSection("settings.contact")
  const digits = c.phone.replace(/\D/g, "")
  const e164 = digits.length === 10 ? `+1${digits}` : digits ? `+${digits}` : ""
  return {
    ...c,
    phoneHref: e164 ? `tel:${e164}` : "",
    phoneSchema: e164.length === 12 ? `+1-${e164.slice(2, 5)}-${e164.slice(5, 8)}-${e164.slice(8)}` : e164,
    instagramUrl: c.instagram ? `https://www.instagram.com/${c.instagram.replace(/^@/, "")}` : "",
  }
}
