// Where the button of a section can go: the built-in pages and the main parts of
// the home page, the quote form at the end of the same page, another section of
// that page, every page made in the editor, or a phone call.
import { isBlockKey, isCustomPage, type LayoutItem } from "@/cms/layout"
import { resolveHref } from "@/cms/paths"
import type { Rows, Site } from "@/cms/rows"
import type { CustomPage, PageKey } from "@/cms/types"

export type LinkOption = { value: string; label: string }

const BUILT_IN: LinkOption[] = [
  { value: "/quote", label: "Quote page" },
  { value: "/menu", label: "Menu page" },
  { value: "/#packages", label: "Packages" },
  { value: "/#events", label: "Events we cater" },
  { value: "/#area", label: "Where we serve" },
]

export const DEFAULT_LINK = "/quote"
export const FORM_LINK = "#quote"
export const PHONE_LINK = "tel"
export const NO_LINK = ""

export const isLinkTarget = (value: unknown): value is string =>
  value === FORM_LINK ||
  value === PHONE_LINK ||
  isCustomPage(value) ||
  (typeof value === "string" && isBlockKey(value)) ||
  BUILT_IN.some((o) => o.value === value)

// The id an added section has on its page: "block.1a2b3c4d" → "block-1a2b3c4d".
export const anchorFor = (id: string) => id.replace(".", "-")

// The choices for a section on `page`. Only pages made in the editor always
// end with the quote form, so only their sections can jump to it. `sections`
// are the other added sections of the page.
export function linkOptions(
  pages: { key: CustomPage; name: string; status: string }[],
  page: PageKey,
  sections: { id: string; title: string }[] = [],
): LinkOption[] {
  return [
    ...(isCustomPage(page) ? [{ value: FORM_LINK, label: "The quote form on this page" }] : []),
    ...BUILT_IN,
    { value: PHONE_LINK, label: "Call the phone number" },
    ...pages
      .filter((p) => p.key !== page)
      .map((p) => ({ value: p.key, label: p.status === "published" ? p.name : `${p.name} (draft)` })),
    ...sections.map(({ id, title }) => ({ value: id, label: `On this page: ${title}` })),
  ]
}

// The other added sections of the page that have a heading to go by.
export const sectionLinks = (rows: Rows, items: LayoutItem[], from: string) =>
  items.flatMap(({ id }) => {
    const title = id !== from && isBlockKey(id) ? rows[id]?.title : null
    return typeof title === "string" && title.trim() ? [{ id, title: title.trim() }] : []
  })

// The address behind a choice, or null when there's nothing to open.
export function hrefOf(link: string, site: Pick<Site, "paths" | "contact">): string | null {
  if (!link) return null
  if (link === PHONE_LINK) return site.contact.phoneHref || null
  if (isBlockKey(link)) return `#${anchorFor(link)}`
  return resolveHref(link, site.paths)
}
