// The forms of the sections are lists of fields. These make one field each, and
// the sets that several sections share.
import {
  align,
  applies,
  background,
  boxColor,
  buttonLook,
  columns,
  designs,
  everySection,
  headingSize,
  look,
  noPhoto,
  photoFrame,
  photoShape,
  photoSide,
  photoZoom,
  space,
  width,
} from "@/cms/look"
import type { Field, ImageValue, Rich } from "@/cms/types"

export { applies }

type When = Field["when"]

export const text = (key: string, label: string, help?: string, when?: When): Field => ({ type: "text", key, label, help, when })
export const area = (key: string, label: string, help?: string): Field => ({ type: "text", key, label, help, multiline: true })
export const code = (key: "html" | "css", label: string, help: string): Field => ({ type: "code", key, label, help, language: key })
export const rich = (key: string, label: string, help?: string): Field => ({ type: "rich", key, label, help })
export const image = (key: string, label: string, help?: string, when?: When): Field => ({ type: "image", key, label, help, when })
export const toggle = (key: string, label: string, help?: string, when?: When): Field => ({ type: "toggle", key, label, help, when })
export const link = (key: string, label: string, help?: string): Field => ({ type: "link", key, label, help })
export const maybeLink = (key: string, label: string, help?: string): Field => ({ type: "link", key, label, help, optional: true })
export const select = (key: string, label: string, options: [string, string][], help?: string, when?: When): Field => ({
  type: "select",
  key,
  label,
  help,
  when,
  options: options.map(([value, l]) => ({ value, label: l })),
})
export const list = (
  key: string,
  label: string,
  itemName: string,
  item: Field[],
  extra: { help?: string; titleKey?: string; max?: number } = {},
): Field => ({ type: "list", key, label, itemName, item, ...extra })
export const design = (field: Field): Field => ({ ...field, group: "design" })

export const r = (value: string): Rich => value
export const img = (src: string, alt: string): ImageValue => ({ src, alt })

const eyebrow = text("eyebrow", "Small line above the heading", "Leave empty for none.")
const title = text("title", "Heading")
const secondButton = [text("second", "Second button", "Leave empty for none."), link("secondLink", "Second button opens")]

// ---- The top of a page: the home page's and every made page's -----------------

export const TOP_DESIGNS = {
  split: "Photo beside",
  form: "Quote form beside",
  card: "In a box",
  photos: "Three photos",
  wide: "Wide photo",
  window: "In the cart window",
  wave: "Photo under a wave",
  words: "Words only",
}

// Everything but the words, which the two kinds of page name differently.
export const topExtras: Field[] = [
  image("photo2", "Second photo", undefined, ["design", "photos"]),
  image("photo3", "Third photo", undefined, ["design", "photos"]),
  text("stickerSmall", "Round sticker, small line"),
  text("stickerBig", "Round sticker, big line", "Leave both lines empty for no sticker."),
  list("facts", "Facts under the buttons", "fact", [text("label", "Label"), text("value", "Value")], { titleKey: "value", max: 4 }),
]
export const topDesign: Field[] = [
  designs(...(Object.entries(TOP_DESIGNS) as [string, string][])),
  background(),
  boxColor("mint", ["design", "card"]),
  photoSide(["design", "split", "card", "photos", "form", "window"]),
  photoShape(["design", "split"]),
  photoFrame(["design", "split", "wide", "photos"]),
  align(["design", "words", "wide", "wave"]),
  headingSize(),
  space(),
]
export const topLook = {
  design: "split",
  boxColor: "mint",
  photoSide: "right",
  photoShape: "tall",
  photoFrame: "shadow",
  align: "left",
  ...look(),
}
export const noExtras = { photo2: noPhoto, photo3: noPhoto, stickerSmall: "", stickerBig: "", facts: [] as { label: string; value: string }[] }

// ---- Reviews -----------------------------------------------------------------

export type Quote = { text: string; name: string; detail: string }

export const reviewFields: Field[] = [
  eyebrow,
  text("title", "Heading", "Leave empty for none."),
  list(
    "quotes",
    "Reviews",
    "review",
    [
      area("text", "What they said", "Their own words, without quotation marks."),
      text("name", "Who said it", "For example Maria S. Leave empty if you don’t know."),
      text("detail", "Their event or where it’s from", "For example Office breakfast, 80 guests, or Google review."),
    ],
    { titleKey: "text", max: 12 },
  ),
  text("rating", "Line about your rating", "For example 4.9 on Google, 120 reviews. Only what’s true today. Leave empty for none."),
  image("photo", "Photo", undefined, ["design", "photo"]),
  designs(["big", "Big quotes"], ["postcards", "Postcards"], ["cards", "Cards"], ["one", "One big review"], ["photo", "With a photo"]),
  background(),
  boxColor("white", ["design", "cards", "postcards"]),
  columns(2, 3)(["design", "cards"]),
  photoSide(["design", "photo"]),
  headingSize(),
  space(),
]
export const reviewLook = { rating: "", photo: noPhoto, design: "big", boxColor: "white", columns: "3", photoSide: "left", ...look() }

// ---- Photo grids ---------------------------------------------------------------

export const SPANS: [string, string][] = [
  ["", "Small"],
  ["wide", "Wide"],
  ["tall", "Tall"],
  ["big", "Big"],
]
export const photoItems = list(
  "items",
  "Photos",
  "photo",
  [
    image("image", "Photo"),
    select("span", "Size in the grid", SPANS, "For the design with different sizes."),
    text("caption", "Line under the photo", "Leave empty for none."),
  ],
  { max: 12 },
)
export const photoDesign: Field[] = [
  designs(["mosaic", "Different sizes"], ["wave", "In a wave"], ["even", "All the same"], ["tall", "Tall photos"]),
  background(),
  columns(2, 3, 4)(["design", "even", "tall"]),
  photoFrame(["design", "even", "tall", "wave"]),
  headingSize(),
  space(),
]
export const photoLook = { design: "mosaic", columns: "3", photoFrame: "line", ...look() }

// ---- Text and a photo ------------------------------------------------------------

export const points = list("points", "Short points under the text", "point", [text("title", "Title"), text("line", "Line")], { titleKey: "title", max: 4 })
export const besidePhoto: Field[] = [photoSide(), photoShape(), photoFrame()]

export { align, background, boxColor, buttonLook, columns, designs, everySection, eyebrow, headingSize, look, noPhoto, photoFrame, photoShape, photoSide, photoZoom, secondButton, space, title, width }
