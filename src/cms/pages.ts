// Pages made in the editor. Each is one content row, "page.<8 hex>", with its
// name, address, what Google sees and whether it's published. Its sections are
// ordinary rows: "header.<same hex>" for the top of the page, "block.<8 hex>"
// for each added section and "layout.page.<hex>" for their order. No new
// tables, and nothing here touches the database, so the editor's screens, the
// server and the tests share it.
import { site } from "@/content/site"
import type { CustomPage, Field, ImageValue, Rich } from "@/cms/types"
import { richToText } from "@/cms/rich"

export type PageStatus = "draft" | "published"

export type PageInfo = {
  key: CustomPage
  name: string
  slug: string
  status: PageStatus
  // What Google shows. Empty means "use the page's name and its first lines".
  title: string
  description: string
  shareImage: ImageValue
  // "service" tells Google the page is about something Wake offers.
  kind: "service" | "general"
  service: string
  noindex: boolean
  footer: boolean
  createdAt: string
  publishedAt: string | null
  // Addresses the page had while published: they still open it.
  previous: string[]
}

// Everything the "Address and Google" screen can change.
export const PAGE_FIELDS = {
  name: { type: "text", key: "name", label: "Page name", help: "Shown in the footer link and in this editor." },
  slug: { type: "slug", key: "slug", label: "Web address", help: "Lowercase letters, numbers and dashes, like wedding-coffee." },
  title: { type: "text", key: "title", label: "Title in Google", help: "The blue link. Say what it is and where." },
  description: {
    type: "text",
    key: "description",
    label: "Description in Google",
    help: "The lines under the link. Say what guests get and who it’s for.",
    multiline: true,
  },
  shareImage: {
    type: "image",
    key: "shareImage",
    label: "Photo for shared links",
    help: "Shown when someone sends the page in a text or posts it. Leave empty to use the photo at the top of the page.",
  },
  kind: {
    type: "select",
    key: "kind",
    label: "What the page is about",
    options: [
      { value: "service", label: "A service or event type" },
      { value: "general", label: "Something else" },
    ],
  },
  service: { type: "text", key: "service", label: "Name of the service", help: "Leave empty to use the page name." },
  footer: { type: "toggle", key: "footer", label: "Link to it in the footer", help: "Visitors and Google find the page from every other page." },
  noindex: { type: "toggle", key: "noindex", label: "Keep it out of Google", help: "The page still opens for anyone with the link." },
} satisfies Record<string, Field>

export type PageInput = Pick<PageInfo, "name" | "slug" | "title" | "description" | "shareImage" | "kind" | "service" | "noindex" | "footer">

const str = (value: unknown) => (typeof value === "string" ? value : "")

// A stored row as a page, with every field in place.
export function toPageInfo(key: CustomPage, data: Record<string, unknown>): PageInfo {
  const image = (data.shareImage ?? {}) as Partial<ImageValue>
  return {
    key,
    name: str(data.name).trim() || "Untitled page",
    slug: str(data.slug),
    status: data.status === "published" ? "published" : "draft",
    title: str(data.title),
    description: str(data.description),
    shareImage: { src: str(image.src), alt: str(image.alt) },
    kind: data.kind === "general" ? "general" : "service",
    service: str(data.service),
    noindex: data.noindex === true,
    footer: data.footer === true,
    createdAt: str(data.createdAt),
    publishedAt: str(data.publishedAt) || null,
    previous: Array.isArray(data._previous) ? data._previous.filter((s): s is string => typeof s === "string") : [],
  }
}

// ---- What Google and shared links get ---------------------------------------

// About as much as Google shows before it cuts a line short.
export const TITLE_MAX = 60
export const DESCRIPTION_MAX = 155

export const pageTitle = (page: Pick<PageInfo, "title" | "name">) => page.title.trim() || `${page.name} | ${site.name}`

// The page's own description, or its first lines, ended at a whole word.
export function pageDescription(page: Pick<PageInfo, "description">, intro: Rich) {
  const own = page.description.trim()
  if (own) return own
  const text = richToText(intro)
  if (text.length <= DESCRIPTION_MAX) return text
  const cut = text.slice(0, DESCRIPTION_MAX + 1)
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "))
  return sentence > 60 ? cut.slice(0, sentence + 1) : cut.slice(0, cut.lastIndexOf(" ")).replace(/[,:]$/, "")
}

// The questions a page shows, for its structured data: every visible
// "Questions and answers" section, in order.
export function questionsOn(rows: Record<string, Record<string, unknown> | undefined>, items: { id: string; hidden?: boolean }[]) {
  return items.flatMap((item) => {
    const row = item.hidden ? undefined : rows[item.id]
    return row?.type === "faq" && Array.isArray(row.items) ? (row.items as { question: string; answer: Rich }[]) : []
  })
}

// ---- Before it's published ---------------------------------------------------

export type HeaderText = { title: string; titleAccent: string; intro: Rich; photo: ImageValue }

export type PublishCheck = {
  // Has to be fixed first.
  problem: string | null
  // Worth fixing, but the page can go live without.
  notes: string[]
}

// `samples` names the visible sections that still show example text.
export function checkBeforePublish(page: PageInfo, header: HeaderText, samples: string[]): PublishCheck {
  const problem = !page.slug
    ? "The page needs a web address first."
    : !`${header.title}${header.titleAccent}`.trim()
      ? "The page needs a heading first. Write one at the top of the page."
      : null
  const notes: string[] = []
  if (samples.length) notes.push(`Example text is still in ${samples.map((name) => `“${name}”`).join(", ")}.`)
  if (!page.title.trim()) notes.push(`No title for Google yet, so it will be “${pageTitle(page)}”.`)
  if (!page.description.trim()) notes.push("No description for Google yet, so it will be the first lines of the page.")
  if (header.photo.src && !header.photo.alt.trim()) notes.push("The photo at the top doesn’t say what it shows.")
  if (page.noindex) notes.push("The page is set to stay out of Google.")
  return { problem, notes }
}
