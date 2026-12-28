// Where the button of an added section can go: the built-in pages, the quote
// form at the end of the same page, and every page made in the editor.
import { isCustomPage } from "@/cms/layout"
import type { CustomPage, PageKey } from "@/cms/types"

export type LinkOption = { value: string; label: string }

const BUILT_IN: LinkOption[] = [
  { value: "/quote", label: "Quote page" },
  { value: "/menu", label: "Menu page" },
  { value: "/#packages", label: "Packages" },
]

export const DEFAULT_LINK = "/quote"
export const FORM_LINK = "#quote"

export const isLinkTarget = (value: unknown): value is string =>
  value === FORM_LINK || isCustomPage(value) || BUILT_IN.some((o) => o.value === value)

// The choices for a section on `page`. Only pages made in the editor always
// end with the quote form, so only their sections can jump to it.
export function linkOptions(pages: { key: CustomPage; name: string; status: string }[], page: PageKey): LinkOption[] {
  return [
    ...(isCustomPage(page) ? [{ value: FORM_LINK, label: "The quote form on this page" }] : []),
    ...BUILT_IN,
    ...pages
      .filter((p) => p.key !== page)
      .map((p) => ({ value: p.key, label: p.status === "published" ? p.name : `${p.name} (draft)` })),
  ]
}
