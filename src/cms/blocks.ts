// Sections the client can add to a page, each a Wake-style template with its
// own fields. An added section is stored as the content row "block.<id>" with
// its type and page; its place on the page lives in the layout (layout.ts).
// Also the first section of a page made in the editor (PAGE_HEADER, stored as
// "header.<id>"): every such page has exactly one, and it can't be removed.
import type { Field, ImageValue, Rich, SectionDef } from "@/cms/types"
import { findSection } from "@/cms/sections"
import { isBlockKey, isCustomPage, isHeaderKey, isLayoutPage, layoutOf, pageOfHeader, type LayoutPage } from "@/cms/layout"
import { DEFAULT_LINK, FORM_LINK } from "@/cms/links"

const text = (key: string, label: string, help?: string): Field => ({ type: "text", key, label, help })
const area = (key: string, label: string, help?: string): Field => ({ type: "text", key, label, help, multiline: true })
const rich = (key: string, label: string, help?: string): Field => ({ type: "rich", key, label, help })
const image = (key: string, label: string, help?: string): Field => ({ type: "image", key, label, help })
const select = (key: string, label: string, options: [string, string][], help?: string): Field => ({
  type: "select",
  key,
  label,
  help,
  options: options.map(([value, l]) => ({ value, label: l })),
})
const buttonLink: Field = { type: "link", key: "buttonLink", label: "Button opens" }
const img = (src: string, alt: string): ImageValue => ({ src, alt })
const r = (value: string): Rich => value

// Example text in the templates. Fine in a draft or a hidden section; before a
// page is published the editor points at whatever is still there.
export const SAMPLE = {
  eyebrow: "New section",
  heading: "Your heading here.",
  text: "Write a few lines here. Select words to make them bold, a link or a color.",
  line: "One more line if you need it.",
  points: ["First point", "Second point", "Third point"],
  point: "A short line about it.",
  questions: ["Your first question?", "Your second question?"],
  answer: "The answer.",
  intro: "Write two or three short lines here. What do guests get, and who is it for?",
  service: "Say what makes it worth booking. What do you bring, and how does it work on the day?",
  event: "Say how it goes at this kind of event. When do you arrive, what do guests get, and what do people love about it?",
}
const SAMPLES = new Set(Object.values(SAMPLE).flat())

// Whether a section still shows any of it, wherever it sits in the data.
export function hasSample(value: unknown): boolean {
  if (typeof value === "string") return SAMPLES.has(value.trim())
  return Boolean(value) && typeof value === "object" && Object.values(value as object).some(hasSample)
}

function blockType<D extends Record<string, unknown>>(def: {
  label: string
  description: string
  icon: "image" | "megaphone" | "grid" | "list" | "help" | "mouse"
  fields: Field[]
  defaults: D
}) {
  return def
}

export const BLOCK_TYPES = {
  textPhoto: blockType({
    label: "Text and photo",
    description: "A heading, a paragraph and a button next to a photo.",
    icon: "image",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      rich("body", "Text"),
      image("photo", "Photo", "Leave empty for text only."),
      select("photoSide", "Photo side", [
        ["left", "Left"],
        ["right", "Right"],
      ]),
      select("background", "Background", [
        ["paper", "Light"],
        ["mint", "Mint"],
        ["sand", "Sand"],
      ]),
      text("button", "Button", "Leave empty for no button."),
      buttonLink,
    ],
    defaults: {
      eyebrow: SAMPLE.eyebrow,
      title: SAMPLE.heading,
      body: r(SAMPLE.text),
      photo: img("wake-coffee-cup-with-latte-art-2", "A latte with rosetta art in a white Wake cup"),
      photoSide: "left",
      background: "paper",
      button: "Get my custom quote",
      buttonLink: DEFAULT_LINK,
    },
  }),
  statement: blockType({
    label: "Big statement",
    description: "One bold line on a colored band, like “Good Food Doesn’t Lie.”",
    icon: "megaphone",
    fields: [
      text("title", "Big line"),
      area("body", "Line under it", "Leave empty for none."),
      select("background", "Band color", [
        ["gold", "Gold"],
        ["mint", "Mint"],
        ["teal", "Teal"],
        ["ink", "Dark"],
      ]),
      { type: "toggle", key: "mascot", label: "Show the mascot" },
    ],
    defaults: {
      title: "Good coffee, good people.",
      body: SAMPLE.line,
      background: "gold",
      mascot: true,
    },
  }),
  gallery: blockType({
    label: "Photo gallery",
    description: "A grid of photos with a heading.",
    icon: "grid",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      {
        type: "list",
        key: "items",
        label: "Photos",
        itemName: "photo",
        max: 12,
        item: [
          image("image", "Photo"),
          select("span", "Size in the grid", [
            ["", "Small"],
            ["wide", "Wide"],
            ["tall", "Tall"],
            ["big", "Big"],
          ]),
        ],
      },
    ],
    defaults: {
      eyebrow: "Photos",
      title: "A few more moments.",
      items: [
        { image: img("wake-mobile-cafe-draft-latte-truck", "The Wake kei truck with draft lattes on tap"), span: "wide" },
        { image: img("branded-iced-coffee-cups-at-event", "Two iced lattes in Wake cups held up at an event"), span: "" },
        { image: img("wake-espresso-bar-teacher-appreciation", "The Wake Espresso Bar set up at a school"), span: "" },
      ],
    },
  }),
  cards: blockType({
    label: "Points",
    description: "Three to six short points, each with a title and a line.",
    icon: "list",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      {
        type: "list",
        key: "items",
        label: "Points",
        itemName: "point",
        titleKey: "title",
        max: 6,
        item: [text("title", "Title"), area("line", "Line")],
      },
    ],
    defaults: {
      eyebrow: "Why Wake",
      title: "What you can count on.",
      items: [
        { title: SAMPLE.points[0], line: SAMPLE.point },
        { title: SAMPLE.points[1], line: SAMPLE.point },
        { title: SAMPLE.points[2], line: SAMPLE.point },
      ],
    },
  }),
  faq: blockType({
    label: "Questions and answers",
    description: "Questions that open to show their answer.",
    icon: "help",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      {
        type: "list",
        key: "items",
        label: "Questions",
        itemName: "question",
        titleKey: "question",
        item: [text("question", "Question"), rich("answer", "Answer")],
      },
    ],
    defaults: {
      eyebrow: "FAQ",
      title: "Questions, answered.",
      items: [
        { question: SAMPLE.questions[0], answer: r(SAMPLE.answer) },
        { question: SAMPLE.questions[1], answer: r(SAMPLE.answer) },
      ],
    },
  }),
  cta: blockType({
    label: "Call to action",
    description: "A box that asks for a quote, with a button.",
    icon: "mouse",
    fields: [text("title", "Heading"), area("body", "Text"), text("button", "Button"), buttonLink],
    defaults: {
      title: "Planning an event?",
      body: "Tell us the date and the place. We’ll come back with the right setup and a custom quote.",
      button: "Get my custom quote",
      buttonLink: DEFAULT_LINK,
    },
  }),
}

export type BlockTypeKey = keyof typeof BLOCK_TYPES
export type BlockData<T extends BlockTypeKey> = (typeof BLOCK_TYPES)[T]["defaults"]

export const isBlockType = (type: unknown): type is BlockTypeKey => typeof type === "string" && Object.hasOwn(BLOCK_TYPES, type)
export const anchorFor = (id: string) => id.replace(".", "-")

// What a new section starts with. On a page made in the editor its button
// jumps to the quote form at the end of that page instead of leaving it.
export function startingValues(type: BlockTypeKey, page: LayoutPage): Record<string, unknown> {
  const { defaults } = BLOCK_TYPES[type]
  return { ...defaults, ...(isCustomPage(page) && "buttonLink" in defaults && { buttonLink: FORM_LINK }) }
}

export function blockDef(id: string, type: BlockTypeKey, page: LayoutPage): SectionDef {
  const t = BLOCK_TYPES[type]
  return {
    key: id,
    page,
    title: t.label,
    description: t.description,
    path: `${layoutOf(page).path}#${anchorFor(id)}`,
    fields: t.fields,
    defaults: t.defaults,
  }
}

// ---- The top of a page made in the editor ------------------------------------

export const PAGE_HEADER = {
  title: "Top of the page",
  description: "The main heading, the first lines and the photo beside them. Every page has one, and it stays first.",
  fields: [
    text("eyebrow", "Small line above the heading"),
    text("title", "Heading", "What it is, the way people search for it, like “Wedding coffee catering”."),
    text("titleAccent", "End of the heading, in teal", "Good for the place. Leave empty for one color."),
    rich("intro", "First lines", "Two or three short sentences."),
    text("button", "Button", "It scrolls to the quote form at the end of the page. Leave empty for no button."),
    image("photo", "Photo", "Leave empty for text only."),
  ],
  defaults: {
    eyebrow: "",
    title: "",
    titleAccent: "",
    intro: r(""),
    button: "Get my custom quote",
    photo: img("", ""),
  },
}
export type HeaderData = (typeof PAGE_HEADER)["defaults"]

export function headerDef(key: string): SectionDef {
  const page = pageOfHeader(key)
  return { ...PAGE_HEADER, key, page, path: page }
}

// The definition behind any editable key: a built-in section, the top of a
// page, or an added section (needs its stored value for the type and page).
export function defFor(key: string, value?: Record<string, unknown> | null): SectionDef | null {
  const builtIn = findSection(key)
  if (builtIn) return builtIn as SectionDef
  if (isHeaderKey(key)) return headerDef(key)
  if (!isBlockKey(key) || !value || !isBlockType(value.type)) return null
  return blockDef(key, value.type, isLayoutPage(value.page) ? value.page : "home")
}
