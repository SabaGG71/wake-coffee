// How a section looks, next to what it says: ordinary fields that the editor
// shows under "Design" (group: "design"). Every section has a background, the
// size of its heading and the room around it; the rest depends on the section.
import type { Field, ImageValue } from "@/cms/types"

type When = Field["when"]
type Option = [value: string, label: string]

const choice = (key: string, label: string, options: Option[], help?: string) => (when?: When): Field => ({
  type: "select",
  key,
  label,
  help,
  when,
  group: "design",
  options: options.map(([value, l]) => ({ value, label: l })),
})

// The ready designs of a section, chosen by picture. The first is the default.
export const designs = (...options: Option[]): Field => ({
  type: "select",
  key: "design",
  label: "Design",
  group: "design",
  pictures: true,
  options: options.map(([value, label]) => ({ value, label })),
})

export const background = (own = "paper"): Field => ({ type: "background", key: "background", label: "Background", own, group: "design" })
export const boxColor = (own = "mint", when?: When, label = "Color of the box"): Field => ({ type: "background", key: "boxColor", label, own, group: "design", when })

export const headingSize = choice("headingSize", "Heading size", [
  ["small", "Small"],
  ["normal", "Normal"],
  ["large", "Large"],
])
export const space = choice("space", "Room above and below", [
  ["none", "None"],
  ["small", "Small"],
  ["normal", "Normal"],
  ["large", "Large"],
])
export const align = choice("align", "Text", [
  ["left", "Left"],
  ["center", "Centered"],
])
export const photoSide = choice("photoSide", "Photo side", [
  ["left", "Left"],
  ["right", "Right"],
])
export const photoShape = choice("photoShape", "Photo shape", [
  ["tall", "Tall"],
  ["square", "Square"],
  ["wide", "Wide"],
  ["arch", "Arch"],
])
export const photoFrame = choice("photoFrame", "Photo frame", [
  ["shadow", "Line and shadow"],
  ["line", "Line"],
  ["none", "None"],
])
export const width = choice("width", "Width", [
  ["page", "As wide as the rest"],
  ["wide", "Edge to edge"],
])
export const photoZoom = choice("photoZoom", "Zoom", [
  ["normal", "Normal"],
  ["close", "Close up"],
])
export const buttonLook = choice("buttonLook", "Button", [
  ["solid", "Filled"],
  ["line", "Outlined"],
])
export const columns = (...counts: number[]) =>
  choice(
    "columns",
    "In a row",
    counts.map((n) => [String(n), String(n)]),
    "On a computer. Phones show fewer.",
  )

// What every section has. `own` is the background it comes with.
export const everySection = (own = "paper"): Field[] => [background(own), headingSize(), space()]
export const look = (own = "paper") => ({ background: own, headingSize: "normal", space: "normal" })

export const isDesign = (field: Field) => field.group === "design"

// Whether a field matters with the section's other choices: the shape of the
// photo only shows in the designs that let it have one.
export function applies(field: Field, value: Record<string, unknown>) {
  if (!field.when) return true
  const [key, ...values] = field.when
  return values.includes(String(value[key] ?? ""))
}

export const noPhoto: ImageValue = { src: "", alt: "" }
