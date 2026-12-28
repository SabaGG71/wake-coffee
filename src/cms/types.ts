// The shapes behind the site editor. Every editable section is a list of
// fields; the editor builds its form from them and the server checks every
// save against them (src/cms/normalize.ts).

// Rich text is Tiptap's JSON, limited to paragraphs, line breaks, bulleted and
// numbered lists, bold, italic, links and a text color from the Wake palette.
// A plain string also works (the defaults in code): blank lines split it into
// paragraphs.
export type RichMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "link"; attrs: { href: string; target?: string | null } }
  | { type: "textStyle"; attrs: { color: string } }

export type RichNode = {
  type: "paragraph" | "text" | "hardBreak" | "bulletList" | "orderedList" | "listItem"
  text?: string
  marks?: RichMark[]
  content?: RichNode[]
}

export type RichDoc = { type: "doc"; content: RichNode[] }
export type Rich = string | RichDoc

// "src" is a built-in photo name ("wake-iced-latte") or an upload ("media:<id>").
export type ImageValue = { src: string; alt: string }

// The package comparison table. A cell is "yes" (✓), "" (blank), "dots:1" to
// "dots:3" (●○○ to ●●●), or any other text, shown as written.
export type TableValue = { columns: string[]; rows: { label: string; cells: string[] }[] }

type Base = { key: string; label: string; help?: string }

export type Field =
  | (Base & { type: "text"; multiline?: boolean; placeholder?: string })
  | (Base & { type: "slug" })
  // Where a button goes: a page of the site, or a page made in the editor
  // (src/cms/links.ts).
  | (Base & { type: "link" })
  | (Base & { type: "rich" })
  | (Base & { type: "image" })
  | (Base & { type: "select"; options: { value: string; label: string }[] })
  | (Base & { type: "toggle" })
  | (Base & { type: "colors"; max: number })
  | (Base & { type: "list"; item: Field[]; itemName: string; titleKey?: string; max?: number })
  | (Base & { type: "table" })

// A page made in the editor: "page." and eight hex digits (src/cms/pages.ts).
export type CustomPage = `page.${string}`
export type BuiltInPage = "home" | "menu" | "quote"
export type PageKey = BuiltInPage | "settings" | CustomPage

export type SectionDef = {
  key: string
  page: PageKey
  title: string
  // One plain line for the client: what this is and where it shows.
  description: string
  // Where "View on site" goes. For a section on a page made in the editor this
  // starts with the page's key; resolveHref turns it into the address.
  path: string
  fields: Field[]
  defaults: Record<string, unknown>
}

export const PAGES: { key: BuiltInPage | "settings"; title: string; path: string; description: string }[] = [
  { key: "home", title: "Home page", path: "/", description: "Everything on the main page, top to bottom." },
  { key: "menu", title: "Menu page", path: "/menu", description: "Drinks, food and the headings around them." },
  { key: "quote", title: "Quote page", path: "/quote", description: "The page with the quote form." },
  {
    key: "settings",
    title: "Site settings",
    path: "/",
    description: "Phone, Instagram, footer and what Google shows.",
  },
]
