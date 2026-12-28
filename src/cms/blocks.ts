// Sections the client can add to a page, each a template with its own fields
// and a few ready designs (src/cms/fields.ts). An added section is stored as
// the content row "block.<id>" with its type and page; its place on the page
// lives in the layout (layout.ts). Every built-in section of the site is a
// template too: a copy of it can go on any page.
// Also the first section of a page made in the editor (PAGE_HEADER, stored as
// "header.<id>"): every such page has exactly one, and it can't be removed.
import type { Field, ImageValue, Row, SectionDef, TableValue } from "@/cms/types"
import { SECTIONS, findSection, type SectionData, type SectionKey } from "@/cms/sections"
import { ITEM_LABELS, ITEM_PARTS, isBlockKey, isCustomPage, isHeaderKey, isLayoutPage, layoutOf, pageOfHeader, type LayoutPage } from "@/cms/layout"
import { DEFAULT_LINK, FORM_LINK, NO_LINK, PHONE_LINK, anchorFor } from "@/cms/links"
import * as f from "@/cms/fields"

// Example text in the templates. Fine in a draft or a hidden section; before a
// page is published the editor points at whatever is still there.
export const SAMPLE = {
  eyebrow: "New section",
  heading: "Your heading here.",
  text: "Write a few lines here. Select words to make them bold, a link or a color.",
  line: "One more line if you need it.",
  points: ["First point", "Second point", "Third point"],
  point: "A short line about it.",
  questions: ["Your first question?", "Your second question?", "Your third question?"],
  answer: "The answer.",
  intro: "Write two or three short lines here. What do guests get, and who is it for?",
  service: "Say what makes it worth booking. What do you bring, and how does it work on the day?",
  event: "Say how it goes at this kind of event. When do you arrive, what do guests get, and what do people love about it?",
  rows: ["First row", "Second row", "Third row"],
  html: `<div class="note">
  <h2>Your own section.</h2>
  <p>Change this code, or paste yours over it.</p>
  <a class="note-button" href="#quote">Get my custom quote</a>
</div>

<style>
.note {
  padding: 3rem 1.5rem;
  border: 2px solid var(--wake-ink);
  border-radius: 1.75rem;
  background: #ffffff;
  box-shadow: 10px 10px 0 var(--wake-ink);
  text-align: center;
}

.note-button {
  display: inline-block;
  margin-top: 1.5rem;
  padding: 0.875rem 1.75rem;
  border-radius: 1rem;
  background: var(--wake-teal);
  color: #ffffff;
  text-decoration: none;
}
</style>`,
}
const SAMPLES = new Set(Object.values(SAMPLE).flat())

// Whether a section still shows any of it, wherever it sits in the data.
export function hasSample(value: unknown): boolean {
  if (typeof value === "string") return SAMPLES.has(value.trim())
  return Boolean(value) && typeof value === "object" && Object.values(value as object).some(hasSample)
}

function blockType<D extends Record<string, unknown>>(def: { label: string; description: string; fields: Field[]; defaults: D }) {
  return def
}

const CTA = "Get my custom quote"
const button = [f.text("button", "Button", "Leave empty for no button."), f.link("buttonLink", "Button opens")]

export type Point = { title: string; line: string; image?: ImageValue; link?: string }
export const point = (title: string, line: string): Point => ({ title, line, image: f.noPhoto, link: NO_LINK })

export const BLOCK_TYPES = {
  textPhoto: blockType({
    label: "Text and photo",
    description: "A heading, a paragraph and a button with a photo.",
    fields: [
      f.eyebrow,
      f.title,
      f.rich("body", "Text"),
      f.image("photo", "Photo", "Leave empty for text only."),
      f.points,
      ...button,
      ...f.secondButton,
      f.designs(["beside", "Photo beside"], ["window", "In the cart window"], ["card", "In a box"], ["wide", "Wide photo"], ["words", "Words only"]),
      f.background(),
      f.boxColor("white", ["design", "card"]),
      f.photoSide(["design", "beside", "card", "window"]),
      f.photoShape(["design", "beside"]),
      f.photoFrame(["design", "beside", "wide"]),
      f.align(["design", "words"]),
      f.buttonLook(),
      f.headingSize(),
      f.space(),
    ],
    defaults: {
      eyebrow: SAMPLE.eyebrow,
      title: SAMPLE.heading,
      body: f.r(SAMPLE.text),
      photo: f.img("wake-coffee-cup-with-latte-art-2", "A latte with rosetta art in a white Wake cup"),
      points: [] as { title: string; line: string }[],
      button: CTA,
      buttonLink: DEFAULT_LINK,
      second: "",
      secondLink: DEFAULT_LINK,
      design: "beside",
      boxColor: "white",
      photoSide: "left",
      photoShape: "tall",
      photoFrame: "shadow",
      align: "left",
      buttonLook: "solid",
      ...f.look(),
    },
  }),
  reviews: blockType({
    label: "Reviews",
    description: "What people say about you, in their own words.",
    fields: f.reviewFields,
    defaults: { eyebrow: "", title: "", quotes: [] as f.Quote[], ...f.reviewLook },
  }),
  cards: blockType({
    label: "Points",
    description: "Two to eight short points: what’s included, steps, event types.",
    fields: [
      f.eyebrow,
      f.title,
      f.area("intro", "Line under the heading", "Leave empty for none."),
      f.list(
        "items",
        "Points",
        "point",
        [
          f.text("title", "Title"),
          f.area("line", "Line"),
          f.image("image", "Photo", "Shows in the designs with photos."),
          f.maybeLink("link", "Opens", "Makes the title a link, for example to a page about it."),
        ],
        { titleKey: "title", max: 8 },
      ),
      f.text("between", "Word between them", undefined, ["design", "pair"]),
      f.designs(
        ["lines", "Simple"],
        ["boxes", "Boxes"],
        ["steps", "Numbered steps"],
        ["stamps", "Stamp card"],
        ["board", "Hanging sign"],
        ["rows", "Rows beside the heading"],
        ["photos", "With photos"],
        ["cups", "Cups from above"],
        ["pair", "This or that"],
      ),
      f.background(),
      f.boxColor("white", ["design", "boxes", "photos", "stamps", "board", "pair"]),
      f.boxColor("white", ["design", "cups"], "Color of the saucers"),
      f.photoZoom(["design", "cups"]),
      f.columns(2, 3, 4)(["design", "lines", "boxes", "steps", "photos", "cups"]),
      f.headingSize(),
      f.space(),
    ],
    defaults: {
      eyebrow: "Why Wake",
      title: "What you can count on.",
      intro: "",
      items: SAMPLE.points.map((title): Point => point(title, SAMPLE.point)),
      between: "or",
      design: "lines",
      boxColor: "white",
      photoZoom: "close",
      columns: "3",
      ...f.look(),
    },
  }),
  gallery: blockType({
    label: "Photo gallery",
    description: "A grid of photos with a heading.",
    fields: [f.eyebrow, f.title, f.photoItems, ...f.photoDesign],
    defaults: {
      eyebrow: "Photos",
      title: "A few more moments.",
      items: [
        { image: f.img("wake-mobile-cafe-draft-latte-truck", "The Wake kei truck with draft lattes on tap"), span: "wide", caption: "" },
        { image: f.img("branded-iced-coffee-cups-at-event", "Two iced lattes in Wake cups held up at an event"), span: "", caption: "" },
        { image: f.img("wake-espresso-bar-teacher-appreciation", "The Wake Espresso Bar set up at a school"), span: "", caption: "" },
      ],
      ...f.photoLook,
    },
  }),
  faq: blockType({
    label: "Questions and answers",
    description: "Questions that open to show their answer. Google reads them too.",
    fields: [
      f.eyebrow,
      f.title,
      f.list("items", "Questions", "question", [f.text("question", "Question"), f.rich("answer", "Answer")], { titleKey: "question" }),
      f.designs(["side", "Beside the heading"], ["chat", "Like a chat"], ["center", "In the middle"], ["open", "All answers showing"]),
      f.background(),
      f.headingSize(),
      f.space(),
    ],
    defaults: {
      eyebrow: "FAQ",
      title: "Questions, answered.",
      items: SAMPLE.questions.slice(0, 2).map((question) => ({ question, answer: f.r(SAMPLE.answer) })),
      design: "side",
      ...f.look(),
    },
  }),
  cta: blockType({
    label: "Call to action",
    description: "Asks for a quote, with a button.",
    fields: [
      f.title,
      f.area("body", "Text", "Leave empty for none."),
      ...button,
      f.toggle("phone", "Show the phone number too"),
      f.image("photo", "Photo", undefined, ["design", "photo"]),
      f.toggle("mascot", "Show the mascot", undefined, ["design", "awning", "wave"]),
      f.designs(["box", "In a box"], ["awning", "Under an awning"], ["wave", "On a wave"], ["band", "Across the page"], ["photo", "With a photo"]),
      f.background(),
      f.boxColor("mint", ["design", "box", "photo", "awning"]),
      f.boxColor("mint", ["design", "wave"], "Color of the wave"),
      f.photoSide(["design", "photo"]),
      f.headingSize(),
      f.space(),
    ],
    defaults: {
      title: "Planning an event?",
      body: "Tell us the date and the place. We’ll come back with the right setup and a custom quote.",
      button: CTA,
      buttonLink: DEFAULT_LINK,
      phone: false,
      photo: f.noPhoto,
      mascot: true,
      design: "box",
      boxColor: "mint",
      photoSide: "right",
      ...f.look(),
    },
  }),
  statement: blockType({
    label: "Big statement",
    description: "One bold line across the page, like “Good Food Doesn’t Lie.”",
    fields: [
      f.text("title", "Big line", "In the design with a photo in the letters, one or two short words look best."),
      f.area("body", "Line under it", "Leave empty for none."),
      f.toggle("mascot", "Show the mascot", undefined, ["design", "line"]),
      f.image("photo", "Photo in the letters", undefined, ["design", "letters"]),
      f.designs(["line", "Big line"], ["bubble", "The mascot says it"], ["letters", "Photo in the letters"]),
      f.background("gold"),
      f.align(["design", "line", "letters"]),
      f.photoZoom(["design", "letters"]),
      f.headingSize(),
      f.space(),
    ],
    defaults: { title: "Good coffee, good people.", body: SAMPLE.line, mascot: true, photo: f.noPhoto, design: "line", align: "left", photoZoom: "normal", ...f.look("gold") },
  }),
  names: blockType({
    label: "Names and logos",
    description: "Who you’ve done events with.",
    fields: [
      f.text("title", "Line above the names"),
      f.list("items", "Names", "name", [f.text("name", "Name"), f.image("logo", "Logo", "Shows in the design with logos. A name without one stays a name.")], {
        titleKey: "name",
        max: 24,
        help: "Only companies you’ve really worked with.",
      }),
      f.designs(["names", "Names"], ["logos", "Logos"]),
      f.background(),
      f.align(),
      f.space(),
    ],
    defaults: { title: "We’ve done events with", items: [] as { name: string; logo: { src: string; alt: string } }[], design: "names", align: "left", background: "paper", space: "normal" },
  }),
  table: blockType({
    label: "Comparison table",
    description: "Rows and columns with checkmarks, like the packages table.",
    fields: [f.eyebrow, f.title, { type: "table", key: "table", label: "Table" }, f.background(), f.headingSize(), f.space()],
    defaults: {
      eyebrow: "",
      title: "Compare side by side.",
      table: {
        columns: ["Wake Mobile Café", "The other option"],
        rows: SAMPLE.rows.map((label) => ({ label, cells: ["yes", ""] })),
      } as TableValue,
      ...f.look(),
    },
  }),
  code: blockType({
    label: "Custom code",
    description: "A section from your own HTML and CSS.",
    fields: [
      f.code(
        "html",
        "HTML and CSS",
        "Paste both in here, together or one after the other. They only change this section. The page has its main heading already, so start with <h2>. A link to #quote opens the quote form. The colors of the site work too: var(--wake-teal), and the same with teal-deep, seafoam, gold, paper or ink.",
      ),
      f.text("title", "Name", "Only you see it, in the list of sections."),
      f.width(),
      f.background(),
      f.space(),
    ],
    defaults: { title: "", html: SAMPLE.html, width: "page", background: "paper", space: "normal" },
  }),
}

export type OwnType = keyof typeof BLOCK_TYPES
export type BlockData<T extends OwnType> = (typeof BLOCK_TYPES)[T]["defaults"]

// ---- Built-in sections as templates --------------------------------------------

const NOT_COPIED = ["home.hero", "home.quote", "menu.intro", "quote.desk"]
const PART_KEYS = new Set(Object.values(ITEM_PARTS).flatMap(([, ...parts]) => parts))

export const COPIED = SECTIONS.filter((s) => s.page !== "settings" && !NOT_COPIED.includes(s.key) && !PART_KEYS.has(s.key)).map((s) => s.key)

// The parts kept with a section that has more than one: "menu.tea" is "tea"
// inside a copy of "menu.classics".
export const partsOf = (type: string) => (ITEM_PARTS[type] ?? []).slice(1).map((key) => ({ key: key as SectionKey, name: key.split(".")[1] }))

export type BlockTypeKey = OwnType | SectionKey
export type Template = { label: string; description: string; fields: Field[]; defaults: Row }

export const isOwnType = (type: unknown): type is OwnType => typeof type === "string" && Object.hasOwn(BLOCK_TYPES, type)
export const isBlockType = (type: unknown): type is BlockTypeKey => isOwnType(type) || (typeof type === "string" && COPIED.includes(type as SectionKey))

const copies = new Map<string, Template>()

export function templateOf(type: BlockTypeKey): Template {
  if (isOwnType(type)) return BLOCK_TYPES[type]
  let template = copies.get(type)
  if (!template) {
    const section = findSection(type)!
    const parts = partsOf(type).map(({ key, name }) => ({ name, section: findSection(key)! }))
    template = {
      label: ITEM_LABELS[type] ?? section.title,
      description: section.description,
      // A copy of the packages is there to be seen: hiding it is for its page.
      fields: [
        ...section.fields.filter((field) => field.key !== "show"),
        ...parts.map(({ name, section: part }): Field => ({ type: "group", key: name, label: part.title, fields: part.fields })),
      ],
      defaults: { ...section.defaults, ...Object.fromEntries(parts.map(({ name, section: part }) => [name, part.defaults])) },
    }
    copies.set(type, template)
  }
  return template
}

export function blockDef(id: string, type: BlockTypeKey, page: LayoutPage): SectionDef {
  const { label, ...rest } = templateOf(type)
  return { ...rest, key: id, page, title: label, path: `${layoutOf(page).path}#${anchorFor(id)}` }
}

// What a new section starts with. On a page made in the editor its button
// jumps to the quote form at the end of that page instead of leaving it.
export function startingValues(type: OwnType, page: LayoutPage): Row {
  const { defaults } = BLOCK_TYPES[type]
  return { ...defaults, ...(isCustomPage(page) && "buttonLink" in defaults && { buttonLink: FORM_LINK }) }
}

// ---- The top of a page made in the editor ------------------------------------

export const PAGE_HEADER = {
  title: "Top of the page",
  description: "The main heading, the first lines and the photo beside them. Every page has one, and it stays first.",
  fields: [
    f.eyebrow,
    f.text("title", "Heading", "What it is, the way people search for it, like “Wedding coffee catering”."),
    f.text("titleAccent", "End of the heading, in teal", "Good for the place. Leave empty for one color."),
    f.rich("intro", "First lines", "Two or three short sentences."),
    f.text("button", "Button", "It scrolls to the quote form on the page. Leave empty for no button."),
    ...f.secondButton,
    f.image("photo", "Photo", "Leave empty for text only."),
    ...f.topExtras,
    ...f.topDesign,
  ],
  defaults: {
    eyebrow: "",
    title: "",
    titleAccent: "",
    intro: f.r(""),
    button: CTA,
    second: "",
    secondLink: PHONE_LINK,
    photo: f.noPhoto,
    ...f.noExtras,
    ...f.topLook,
    photoShape: "wide",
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

export type { SectionData }
