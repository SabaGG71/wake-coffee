// Sections the client can add to a page, each a Wake-style template with its
// own fields. An added section is stored as the content row "block.<id>" with
// its type and page; its place on the page lives in the layout (layout.ts).
import type { Field, ImageValue, PageKey, Rich, SectionDef } from "@/cms/types"
import { findSection } from "@/cms/sections"
import { LAYOUTS, isBlockKey, type LayoutPage } from "@/cms/layout"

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
const img = (src: string, alt: string): ImageValue => ({ src, alt })
const r = (value: string): Rich => value

const BUTTON_LINKS: [string, string][] = [
  ["/quote", "Quote page"],
  ["/menu", "Menu page"],
  ["/#packages", "Packages"],
]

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
      select("buttonLink", "Button opens", BUTTON_LINKS),
    ],
    defaults: {
      eyebrow: "New section",
      title: "Your heading here.",
      body: r("Write a few lines here. Select words to make them bold, a link or a color."),
      photo: img("wake-coffee-cup-with-latte-art-2", "A latte with rosetta art in a white Wake cup"),
      photoSide: "left",
      background: "paper",
      button: "Get my custom quote",
      buttonLink: "/quote",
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
      body: "One more line if you need it.",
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
        { title: "First point", line: "A short line about it." },
        { title: "Second point", line: "A short line about it." },
        { title: "Third point", line: "A short line about it." },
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
        { question: "Your first question?", answer: r("The answer.") },
        { question: "Your second question?", answer: r("The answer.") },
      ],
    },
  }),
  cta: blockType({
    label: "Call to action",
    description: "A box that asks for a quote, with a button.",
    icon: "mouse",
    fields: [text("title", "Heading"), area("body", "Text"), text("button", "Button"), select("buttonLink", "Button opens", BUTTON_LINKS)],
    defaults: {
      title: "Planning an event?",
      body: "Tell us the date and the place. We’ll come back with the right setup and a custom quote.",
      button: "Get my custom quote",
      buttonLink: "/quote",
    },
  }),
}

export type BlockTypeKey = keyof typeof BLOCK_TYPES
export type BlockData<T extends BlockTypeKey> = (typeof BLOCK_TYPES)[T]["defaults"]

export const isBlockType = (type: unknown): type is BlockTypeKey => typeof type === "string" && type in BLOCK_TYPES
export const anchorFor = (id: string) => id.replace(".", "-")

export function blockDef(id: string, type: BlockTypeKey, page: LayoutPage): SectionDef {
  const t = BLOCK_TYPES[type]
  return {
    key: id,
    page: page as PageKey,
    title: t.label,
    description: t.description,
    path: `${LAYOUTS[page].path === "/" ? "/" : LAYOUTS[page].path}#${anchorFor(id)}`,
    fields: t.fields,
    defaults: t.defaults,
  }
}

// The definition behind any editable key: a built-in section, or an added
// one (needs its stored value for the type and page).
export function defFor(key: string, value?: Record<string, unknown> | null): SectionDef | null {
  const builtIn = findSection(key)
  if (builtIn) return builtIn as SectionDef
  if (!isBlockKey(key) || !value || !isBlockType(value.type)) return null
  const page = typeof value.page === "string" && value.page in LAYOUTS ? (value.page as LayoutPage) : "home"
  return blockDef(key, value.type, page)
}
