// What a new page starts with: a ready layout, or a copy of a page of the site,
// built-in or made in the editor. Pure functions that return the rows to store
// (src/app/admin/page-actions.ts saves them in one insert).
import { included, steps } from "@/content/home"
import { SAMPLE, point, startingValues, type BlockData, type HeaderData, type OwnType } from "@/cms/blocks"
import { copyOf, newId, relink } from "@/cms/draft"
import { headerKeyOf, isBlockKey, isCustomPage, layoutKey, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { DEFAULT_LINK, FORM_LINK } from "@/cms/links"
import { toPageInfo } from "@/cms/pages"
import { headerOf, itemsOf, sectionOf, type Rows } from "@/cms/rows"
import type { CustomPage } from "@/cms/types"

export type StarterKey = "service" | "event" | "blank"
export type ContentRow = { key: string; data: Record<string, unknown> }
type Section = { [T in OwnType]: { type: T; data: Partial<BlockData<T>> } }[OwnType]

const CTA = "Get my custom quote"

const photo = (src: string, alt: string, span = "") => ({ image: { src, alt }, span, caption: "" })

// The three points and the three steps are the site's own words
// (src/content/home.ts), so a new page never says something the site doesn't.
const whatsIncluded: Section = {
  type: "cards",
  data: { eyebrow: "Included", title: "What comes with it.", items: included.map(({ title, line }) => point(title, line)) },
}
const howItWorks: Section = {
  type: "cards",
  data: { eyebrow: "How it works", title: "Three steps to your event.", items: steps.map(({ title, body }) => point(title, body)), design: "steps" },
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
            photo("wake-mobile-cafe-draft-latte-truck", "The Wake kei truck with draft lattes on tap", "wide"),
            photo("branded-iced-coffee-cups-at-event", "Two iced lattes in Wake cups held up at an event"),
            photo("wake-coffee-and-kitchen-mobile-cart-5", "A Wake coffee cart set up in an office"),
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
            photo("wake-coffee-mobile-truck-setup", "The truck and a cart side by side at an indoor event", "wide"),
            photo("wake-mobile-coffee-truck-setup-at-sunrise", "A Wake cart and flag set up at sunrise"),
            photo("branded-iced-coffee-cups-at-event", "Two iced lattes in Wake cups held up at an event"),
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

function pageRow(key: CustomPage, input: { name: string; slug: string }, kind: "service" | "general"): ContentRow {
  return { key, data: { ...input, kind, status: "draft", createdAt: new Date().toISOString() } }
}

// A new page from a ready layout. The heading is the page's name and the area,
// the same shape as the home page's heading.
export function buildPage(starter: StarterKey, input: { name: string; slug: string }, region: string): { page: CustomPage; rows: ContentRow[] } {
  const { kind, header, sections } = STARTERS[starter]
  const page: CustomPage = `page.${newId()}`
  const blocks = sections.map(({ type, data }) => ({ key: `block.${newId()}`, data: { type, page, ...startingValues(type, page), ...data } }))
  const top: Partial<HeaderData> = {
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

// The top of a page the way a made page has it. The built-in pages have a few
// fields of their own there, and the quote page its form beside the heading.
function topOf(rows: Rows, page: LayoutPage, region: string): Partial<HeaderData> {
  if (isCustomPage(page)) return headerOf(rows, headerKeyOf(page))
  const titleAccent = region ? `in ${region}` : ""
  if (page === "menu") {
    const { body, button, background, space } = sectionOf(rows, "menu.intro")
    return { titleAccent, intro: body, button, background, space, design: "words", headingSize: "small" }
  }
  if (page === "quote") {
    const { eyebrow, body, headingSize } = sectionOf(rows, "quote.desk")
    return { eyebrow, titleAccent, intro: body, button: "", headingSize, design: "form" }
  }
  const { primaryCta, secondaryCta, ...hero } = sectionOf(rows, "home.hero")
  const { show } = sectionOf(rows, "home.packages")
  return { ...hero, titleAccent, button: primaryCta, second: show ? secondaryCta : "", secondLink: "/#packages" }
}

// A copy of a page under its own name and address. The sections, their order
// and what's hidden come along. The heading becomes the new name, and what
// Google shows starts empty, so two pages never compete with the same words.
export function copyPage(stored: Rows, source: LayoutPage, input: { name: string; slug: string }, region = ""): { page: CustomPage; rows: ContentRow[] } | null {
  if (isCustomPage(source) && !stored[source]) return null
  const page: CustomPage = `page.${newId()}`
  // The quote form at the end isn't copied: every made page ends with it.
  const sections = itemsOf(stored, source).flatMap((item) => {
    const row = copyOf(stored, item.id)
    const off = item.id === "home.packages" && !sectionOf(stored, "home.packages").show
    return row ? [{ from: item.id, id: `block.${newId()}`, hidden: item.hidden || off, row }] : []
  })
  // Buttons that jump to a section of the page jump to its copy, and the ones
  // for a quote to the form on the page itself.
  const targets = sections.flatMap(({ from, id }) => (isBlockKey(from) ? [[from, id]] : from === "home.packages" ? [["/#packages", id]] : []))
  if (!isCustomPage(source)) targets.push([DEFAULT_LINK, FORM_LINK])
  const own = (row: Record<string, unknown>) => targets.reduce((next, [from, to]) => relink(next, from, to) as Record<string, unknown>, row)
  return {
    page,
    rows: [
      pageRow(page, input, isCustomPage(source) ? toPageInfo(source, stored[source]!).kind : "service"),
      { key: headerKeyOf(page), data: { ...own(topOf(stored, source, region)), title: input.name } },
      ...sections.map(({ id, row }) => ({ key: id, data: { ...own(row), page } })),
      { key: layoutKey(page), data: { items: sections.map(({ id, hidden }): LayoutItem => (hidden ? { id, hidden } : { id })) } },
    ],
  }
}
