// Page addresses. The menu and quote pages can be renamed in the editor
// (Site settings → Page addresses), and so can every page made there (its own
// "Address and Google" screen); the home page is always "/". Code links to the
// plain "/menu" and "/quote", or to a made page by its key ("page.1a2b3c4d"),
// and runs them through resolveHref, so every link follows a renamed page. An
// old address still opens its page, with the new one as its canonical address
// (src/app/(site)/[page]/page.tsx).
import type { CustomPage } from "@/cms/types"

export type SlugPage = "menu" | "quote"
export type PagePaths = Record<SlugPage, string> & { [page: CustomPage]: string | undefined }

export const SLUG_PAGES: SlugPage[] = ["menu", "quote"]
export const DEFAULT_SLUGS: Record<SlugPage, string> = { menu: "menu", quote: "quote" }
const PAGE_NAMES: Record<SlugPage, string> = { menu: "menu", quote: "quote" }

// Addresses the site uses itself, or could.
export const RESERVED_SLUGS = new Set([
  "admin",
  "media",
  "photos",
  "brand",
  "api",
  "preview",
  "login",
  "static",
  "public",
  "sitemap",
  "robots",
  "favicon",
  "icon",
  "opengraph-image",
  "index",
  "home",
])

// "Our Menu!" → "our-menu".
export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "")
}

// "/quote#form" → "/get-a-quote#form" once the quote page is renamed, and
// "page.1a2b3c4d#photos" → "/weddings#photos". A link to a page that was
// deleted, or isn't published, goes to the quote page.
export function resolveHref(href: string, paths: PagePaths) {
  const builtIn = /^\/(menu|quote)(?=$|[#?])/.exec(href)
  if (builtIn) return paths[builtIn[1] as SlugPage] + href.slice(builtIn[0].length)
  const custom = /^page\.[0-9a-f]{8}(?=$|[#?])/.exec(href)
  if (custom) {
    const path = paths[custom[0] as CustomPage]
    return path ? path + href.slice(custom[0].length) : paths.quote
  }
  return href
}

// ---- Can an address be used? -------------------------------------------------

type Named = { key: CustomPage; name: string; slug: string }
type Slugs = Record<SlugPage, string>

const reserved = (slug: string) => `“${slug}” is taken by the site itself. Pick another address.`
const inUse = (slug: string, name: string) => `“${slug}” is already the address of “${name}”. Pick another one.`

// Why a page made in the editor can't have this address, if it can't. "menu"
// and "quote" always open those pages, whatever they are called now.
export function pageSlugProblem(slug: string, key: CustomPage | null, pages: Named[], builtIn: Slugs): string | null {
  if (!slug) return "Type an address for the page."
  if (RESERVED_SLUGS.has(slug)) return reserved(slug)
  for (const page of SLUG_PAGES) {
    if (slug === builtIn[page] || slug === DEFAULT_SLUGS[page]) return `“${slug}” opens the ${PAGE_NAMES[page]} page. Pick another address.`
  }
  const other = pages.find((p) => p.key !== key && p.slug === slug)
  return other ? inUse(slug, other.name) : null
}

// "weddings", or "weddings-2" when that one is taken.
export function freeSlug(wanted: string, pages: Named[], builtIn: Slugs) {
  const base = slugify(wanted) || "new-page"
  let slug = base
  for (let n = 2; pageSlugProblem(slug, null, pages, builtIn); n++) slug = `${base.slice(0, 56)}-${n}`
  return slug
}

// Why the addresses of the menu and quote pages can't be saved, if they can't.
export function slugProblem(slugs: Record<string, unknown>, pages: Named[]): string | null {
  const seen = new Set<string>()
  for (const page of SLUG_PAGES) {
    const slug = slugs[page]
    if (typeof slug !== "string" || !slug) return `Type an address for the ${PAGE_NAMES[page]} page.`
    if (RESERVED_SLUGS.has(slug)) return reserved(slug)
    if (seen.has(slug)) return "Two pages can’t share one address."
    const other = pages.find((p) => p.slug === slug)
    if (other) return inUse(slug, other.name)
    seen.add(slug)
  }
  return null
}

// ---- Old addresses -----------------------------------------------------------

const MAX_OLD = 10

// The addresses each page had before, oldest first, so they keep working.
// An address a page uses now is never kept as another page's old one.
export function previousSlugs(before: Record<string, unknown>, now: Record<string, unknown>) {
  const kept = (before._previous ?? {}) as Partial<Record<SlugPage, string[]>>
  const used = new Set(SLUG_PAGES.map((page) => now[page]))
  const out: Partial<Record<SlugPage, string[]>> = {}
  for (const page of SLUG_PAGES) {
    const old = [...(kept[page] ?? []), before[page]].filter((s): s is string => typeof s === "string" && Boolean(s) && !used.has(s))
    const unique = [...new Set(old)].slice(-MAX_OLD)
    if (unique.length) out[page] = unique
  }
  return out
}

// The same for one page made in the editor.
export function previousPageSlugs(kept: string[], before: string, now: string) {
  return [...new Set([...kept, before])].filter((slug) => slug && slug !== now).slice(-MAX_OLD)
}
