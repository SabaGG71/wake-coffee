// A section's background, and the text on it. The client picks any color; the
// text, links and buttons that sit on it are worked out from it, so they can
// always be read. Colors in the site's components are CSS variables
// (src/app/globals.css), so a background only has to change those.
import type { CSSProperties } from "react"
import { normalizeHex } from "@/cms/palette"

export const BACKGROUNDS = [
  { key: "paper", label: "Paper", hex: "#fbf9f5" },
  { key: "white", label: "White", hex: "#ffffff" },
  { key: "sand", label: "Sand", hex: "#edeae3" },
  { key: "mint", label: "Mint", hex: "#e3f6f4" },
  { key: "tile", label: "Sea", hex: "#bbe2df" },
  { key: "gold", label: "Gold", hex: "#dbbb49" },
  { key: "teal", label: "Deep teal", hex: "#0a6b60" },
  { key: "navy", label: "Navy", hex: "#002d3f" },
  { key: "ink", label: "Ink", hex: "#00101b" },
] as const

export const isBackground = (value: string) => BACKGROUNDS.some((b) => b.key === value)
export const backgroundHex = (value: string) => BACKGROUNDS.find((b) => b.key === value)?.hex ?? normalizeHex(value)

// ---- Can it be read? ---------------------------------------------------------

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// 1 (the same) to 21 (black on white). Text needs 4.5, big headings 3.
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const PAPER = "#fbf9f5"
const INK = "#00101b"
const NAVY = "#002d3f"
const SLATE = "#2c4954"
const TEAL = "#21857a"
const TEAL_DEEP = "#0a6b60"
const SEAFOAM = "#67c3b9"
const MINT = "#e3f6f4"
const GOLD = "#dbbb49"
const WHITE = "#ffffff"

// The first of these that can be read on the background, or else the last.
const readable = (on: string, enough: number, colors: string[]) => colors.find((c) => contrast(c, on) >= enough) ?? colors[colors.length - 1]

export const isDark = (hex: string) => contrast(WHITE, hex) > contrast(INK, hex)
export const isDarkBackground = (value: string | undefined) => isDark(backgroundHex(value ?? "") ?? PAPER)

// Smaller text on a dark background: softer where there's contrast to spare.
const softWhite = (against: number) => (against >= 12 ? "rgb(255 255 255 / 0.7)" : against >= 5.5 ? "rgb(255 255 255 / 0.88)" : WHITE)

function colorsOn(hex: string): Record<string, string> {
  const dark = isDark(hex)
  const text = dark ? WHITE : INK
  // The teal button, unless it would disappear into the background.
  const button = contrast(TEAL, hex) >= 1.6 ? [TEAL, WHITE, TEAL_DEEP] : dark ? [WHITE, TEAL_DEEP, MINT] : [INK, WHITE, NAVY]
  return {
    "--color-ink": text,
    "--color-slate": dark ? softWhite(contrast(WHITE, hex)) : readable(hex, 4.5, [SLATE, INK]),
    "--color-teal": readable(hex, 3, dark ? [SEAFOAM, MINT, WHITE] : [TEAL, TEAL_DEEP, INK]),
    "--color-teal-deep": readable(hex, 4.5, dark ? [SEAFOAM, MINT, WHITE] : [TEAL_DEEP, INK]),
    "--color-seafoam": contrast(SEAFOAM, hex) >= 1.4 ? SEAFOAM : text,
    "--color-gold": contrast(GOLD, hex) >= 1.4 ? GOLD : text,
    "--primary": button[0],
    "--primary-foreground": button[1],
    "--button-hover": button[2],
    // The outlined button is white on light backgrounds and clear on dark ones.
    "--button-line": dark ? "transparent" : WHITE,
    "--button-line-hover": dark ? "rgb(255 255 255 / 0.14)" : MINT,
  }
}

const ON_PAPER = colorsOn(PAPER)

// A box inside a section: it has a color of its own even when that's the page's.
// Its outline and shadow are ink, but in a dark section a dark box takes the
// color of the text around it: ink wouldn't show there.
export const boxSurface = (value: string | undefined): CSSProperties =>
  ({ ...(surface(value) ?? { backgroundColor: PAPER }), ...(isDarkBackground(value) && { "--frame": "var(--around, var(--wake-ink))" }) }) as CSSProperties

// What to put on the element that has the background: the color, and only those
// text colors that differ from the site's own.
export function surface(value: string | undefined): CSSProperties | undefined {
  const hex = value && value !== "paper" ? backgroundHex(value) : null
  if (!hex) return undefined
  const colors = Object.fromEntries(Object.entries(colorsOn(hex)).filter(([name, color]) => ON_PAPER[name] !== color))
  return { backgroundColor: hex, ...("--color-ink" in colors && { color: colors["--color-ink"] }), ...colors } as CSSProperties
}
