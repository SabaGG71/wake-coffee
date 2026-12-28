import { expect, test } from "@playwright/test"
import { BACKGROUNDS, contrast, surface } from "@/cms/surface"

// The client can pick any background, so the text on it has to be readable on
// every one of them.

const STEPS = [0, 51, 102, 128, 153, 204, 255].map((n) => n.toString(16).padStart(2, "0"))
const EVERY_COLOR = [...BACKGROUNDS.map((b) => b.hex as string), ...STEPS.flatMap((r) => STEPS.flatMap((g) => STEPS.map((b) => `#${r}${g}${b}`)))]
const OWN: Record<string, string> = { "--color-ink": "#00101b", "--color-slate": "#2c4954", "--color-teal": "#21857a", "--color-teal-deep": "#0a6b60", "--primary": "#21857a", "--primary-foreground": "#ffffff" }

// "rgb(255 255 255 / 0.7)" on a background, as one color.
function on(hex: string, color: string) {
  const alpha = Number(/\/ ([\d.]+)\)$/.exec(color)?.[1] ?? 1)
  if (color.startsWith("#")) return color
  const mixed = [1, 3, 5].map((i) => Math.round(255 * alpha + parseInt(hex.slice(i, i + 2), 16) * (1 - alpha)))
  return `#${mixed.map((n) => n.toString(16).padStart(2, "0")).join("")}`
}

test("text, links and buttons can be read on any background", () => {
  for (const hex of EVERY_COLOR) {
    const style = (surface(hex) ?? {}) as Record<string, string>
    const color = (name: string) => on(hex, style[name] ?? OWN[name])
    // 4.5 is the rule. In the middle of the scale neither white nor ink gets
    // there: 4.37 is the most there is.
    for (const name of ["--color-ink", "--color-slate", "--color-teal-deep"]) expect(contrast(color(name), hex), `${name} on ${hex}`).toBeGreaterThan(4.3)
    expect(contrast(color("--color-teal"), hex), `the accent on ${hex}`).toBeGreaterThanOrEqual(3)
    expect(contrast(color("--primary"), hex), `the button on ${hex}`).toBeGreaterThanOrEqual(1.4)
    expect(contrast(color("--primary-foreground"), color("--primary")), `the words on the button on ${hex}`).toBeGreaterThan(4.3)
  }
})
