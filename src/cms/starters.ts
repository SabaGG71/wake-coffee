// What a new page starts with: a ready layout, or a copy of a page already
// made in the editor. Pure functions that return the content rows to store
// (src/app/admin/page-actions.ts saves them in one insert).
import { included, steps } from "@/content/home"
import { SAMPLE, startingValues, type BlockData, type BlockTypeKey, type HeaderData } from "@/cms/blocks"
import { headerKeyOf, isBlockKey, layoutKey, normalizeLayout, type LayoutItem } from "@/cms/layout"
import { toPageInfo } from "@/cms/pages"
import type { CustomPage } from "@/cms/types"

export type StarterKey = "service" | "event" | "blank"
export type ContentRow = { key: string; data: Record<string, unknown> }
type StoredRows = Record<string, Record<string, unknown>>
type Section = { [T in BlockTypeKey]: { type: T; data: Partial<BlockData<T>> } }[BlockTypeKey]

const CTA = "Get my custom quote"

// The three points and the three steps are the site's own words
// (src/content/home.ts), so a new page never says something the site doesn't.
const whatsIncluded: Section = {
  type: "cards",
  data: { eyebrow: "Included", title: "What comes with it.", items: included.map(({ title, line }) => ({ title, line })) },
}
const howItWorks: Section = {
  type: "cards",
  data: { eyebrow: "How it works", title: "Three steps to your event.", items: steps.map(({ title, body }) => ({ title, line: body })) },
}

type Starter = {
  label: string
  description: string
  kind: "service" | "general"
  header: Pick<HeaderData, "eyebrow" | "photo">
  sections: Section[]
}

export const STARTERS: Record<StarterKey, Starter> = {
  service: {
    label: "A service",
    description: "Something you offer, like an espresso bar or draft lattes.",
    kind: "service",
    header: {
      eyebrow: "Mobile coffee service",
      photo: { src: "wake-coffee-and-kitchen-mobile-cart-6", alt: "A Wake coffee cart set for an event, with the truck behind it" },
    },
    sections: [
      {
        type: "textPhoto",
        data: {
          eyebrow: "What you get",
          title: SAMPLE.heading,
          body: SAMPLE.service,
          photo: { src: "wake-coffee-cup-with-latte-art", alt: "A latte with heart art in a Wake cup" },
          background: "sand",
          button: "",
        },
      },
      whatsIncluded,
      {
        type: "gallery",
        data: {
          eyebrow: "Photos",
          title: "From our events.",
          items: [
            { image: { src: "wake-mobile-cafe-draft-latte-truck", alt: "The Wake kei truck with draft lattes on tap" }, span: "wide" },
            { image: { src: "branded-iced-coffee-cups-at-event", alt: "Two iced lattes in Wake cups held up at an event" }, span: "" },
            { image: { src: "wake-coffee-and-kitchen-mobile-cart-5", alt: "A Wake coffee cart set up in an office" }, span: "" },
          ],
        },
      },
      howItWorks,
    ],
  },
  event: {
    label: "An event type",
    description: "A kind of event you cater, like weddings or office breakfasts.",
    kind: "service",
    header: {
      eyebrow: "Coffee for your event",
      photo: { src: "wake-mobile-cafe-food-truck", alt: "The Wake Mobile Café truck serving at an outdoor event on a sunny day" },
    },
    sections: [
      {
        type: "textPhoto",
        data: {
          eyebrow: "On the day",
          title: SAMPLE.heading,
          body: SAMPLE.event,
          photo: { src: "wake-coffee-and-kitchen-mobile-cart-4", alt: "A Wake coffee cart set up inside a gym" },
          photoSide: "right",
          background: "mint",
          button: "",
        },
      },
      {
        type: "gallery",
        data: {
          eyebrow: "Photos",
          title: "From our events.",
          items: [
            { image: { src: "wake-coffee-mobile-truck-setup", alt: "The truck and a cart side by side at an indoor event" }, span: "wide" },
            { image: { src: "wake-mobile-coffee-truck-setup-at-sunrise", alt: "A Wake cart and flag set up at sunrise" }, span: "" },
            { image: { src: "branded-iced-coffee-cups-at-event", alt: "Two iced lattes in Wake cups held up at an event" }, span: "" },
          ],
        },
      },
      howItWorks,
    ],
  },
  blank: {
    label: "Blank",
    description: "A heading, a photo and the quote form. You add the rest.",
    kind: "general",
    header: {
      eyebrow: "Wake Mobile Café",
      photo: { src: "wake-coffee-mobile-truck", alt: "The Wake Mobile Café coffee truck" },
    },
    sections: [],
  },
}

export const isStarter = (value: unknown): value is StarterKey => typeof value === "string" && Object.hasOwn(STARTERS, value)

const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8)

function pageRow(key: CustomPage, input: { name: string; slug: string }, kind: "service" | "general"): ContentRow {
  return { key, data: { ...input, kind, status: "draft", createdAt: new Date().toISOString() } }
}

// A new page from a ready layout. The heading is the page's name and the area,
// the same shape as the home page's heading.
export function buildPage(starter: StarterKey, input: { name: string; slug: string }, region: string): { page: CustomPage; rows: ContentRow[] } {
  const { kind, header, sections } = STARTERS[starter]
  const page: CustomPage = `page.${newId()}`
  const blocks = sections.map(({ type, data }) => ({ key: `block.${newId()}`, data: { type, page, ...startingValues(type, page), ...data } }))
  const top: HeaderData = {
    ...header,
    title: input.name,
    titleAccent: region ? `in ${region}` : "",
    intro: SAMPLE.intro,
    button: CTA,
  }
  return {
    page,
    rows: [
      pageRow(page, input, kind),
      { key: headerKeyOf(page), data: top },
      ...blocks,
      { key: layoutKey(page), data: { items: blocks.map(({ key }): LayoutItem => ({ id: key })) } },
    ],
  }
}

// A copy of a page under its own name and address. The sections, their order
// and what's hidden come along. The heading becomes the new name, and what
// Google shows starts empty, so two pages never compete with the same words.
export function copyPage(stored: StoredRows, source: CustomPage, input: { name: string; slug: string }): { page: CustomPage; rows: ContentRow[] } | null {
  if (!stored[source]) return null
  const page: CustomPage = `page.${newId()}`
  const ids = new Map<string, string>()
  const blocks: ContentRow[] = []
  for (const [key, data] of Object.entries(stored)) {
    if (!isBlockKey(key) || data.page !== source) continue
    const id = `block.${newId()}`
    ids.set(key, id)
    blocks.push({ key: id, data: { ...data, page } })
  }
  const items = normalizeLayout(source, stored[layoutKey(source)]?.items, ids.keys())
  return {
    page,
    rows: [
      pageRow(page, input, toPageInfo(source, stored[source]).kind),
      { key: headerKeyOf(page), data: { ...stored[headerKeyOf(source)], title: input.name } },
      ...blocks,
      { key: layoutKey(page), data: { items: items.map((item): LayoutItem => ({ ...item, id: ids.get(item.id)! })) } },
    ],
  }
}
