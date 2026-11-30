// Page addresses. The menu and quote pages can be renamed in the editor
// (Site settings → Page addresses); the home page is always "/". Code links to
// the plain "/menu" and "/quote" and runs them through resolveHref, so every
// link follows a renamed page; an old address still opens it, with the new
// one as its canonical address (src/app/(site)/[page]/page.tsx).

export type SlugPage = "menu" | "quote"
export type PagePaths = Record<SlugPage, string>

export const SLUG_PAGES: SlugPage[] = ["menu", "quote"]
export const DEFAULT_SLUGS: Record<SlugPage, string> = { menu: "menu", quote: "quote" }
const PAGE_NAMES: Record<SlugPage, string> = { menu: "menu", quote: "quote" }

// Addresses the site uses itself, or could.
export const RESERVED_SLUGS = new Set([
  "admin",
  "media",
  "api",
  "preview",
  "login",
  "static",
  "public",
  "sitemap",
  "robots",
  "favicon",
  "index",
  "home",
])

// "Our Menu!" → "our-menu".
export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "")
}

// "/quote#form" → "/get-a-quote#form" once the quote page is renamed.
export function resolveHref(href: string, paths: PagePaths) {
  const m = /^\/(menu|quote)(?=$|[#?])/.exec(href)
  return m ? paths[m[1] as SlugPage] + href.slice(m[0].length) : href
}

// Why a set of addresses can't be saved, if it can't.
export function slugProblem(slugs: Record<string, unknown>): string | null {
  const seen = new Set<string>()
  for (const page of SLUG_PAGES) {
    const slug = slugs[page]
    if (typeof slug !== "string" || !slug) return `Type an address for the ${PAGE_NAMES[page]} page.`
    if (RESERVED_SLUGS.has(slug)) return `“${slug}” is taken by the site itself. Pick another address.`
    if (seen.has(slug)) return "Two pages can’t share one address."
    seen.add(slug)
  }
  return null
}

// The addresses each page had before, oldest first, so they keep working.
// An address a page uses now is never kept as another page's old one.
export function previousSlugs(before: Record<string, unknown>, now: Record<string, unknown>) {
  const kept = (before._previous ?? {}) as Partial<Record<SlugPage, string[]>>
  const inUse = new Set(SLUG_PAGES.map((page) => now[page]))
  const out: Partial<Record<SlugPage, string[]>> = {}
  for (const page of SLUG_PAGES) {
    const old = [...(kept[page] ?? []), before[page]].filter((s): s is string => typeof s === "string" && Boolean(s) && !inUse.has(s))
    const unique = [...new Set(old)].slice(-10)
    if (unique.length) out[page] = unique
  }
  return out
}
