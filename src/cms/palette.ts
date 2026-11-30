// Text colors. The Wake palette comes first as quick picks; any other color
// can be chosen too (a color picker or a hex code). Saved data holds a hex
// for rich text (Tiptap's color mark) and a palette key or a hex for whole
// lines (`_colors`). Anything that isn't a color is dropped on save.
export const PALETTE = [
  { key: "ink", label: "Ink", hex: "#00101b" },
  { key: "slate", label: "Slate", hex: "#2c4954" },
  { key: "navy", label: "Navy", hex: "#002d3f" },
  { key: "teal", label: "Teal", hex: "#21857a" },
  { key: "tealDeep", label: "Deep teal", hex: "#0a6b60" },
  { key: "seafoam", label: "Sea foam", hex: "#67c3b9" },
  { key: "gold", label: "Gold", hex: "#dbbb49" },
  { key: "white", label: "White", hex: "#ffffff" },
] as const

export type PaletteKey = (typeof PALETTE)[number]["key"]

export const paletteHex = (key: string) => PALETTE.find((c) => c.key === key)?.hex ?? null
export const isPaletteHex = (hex: string) => PALETTE.some((c) => c.hex === hex.toLowerCase())

// "#abc", "#aabbcc", "aabbcc" or "rgb(1, 2, 3)" → "#aabbcc"; anything else → null.
export function normalizeHex(value: string): string | null {
  const v = value.trim().toLowerCase()
  const rgb = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/.exec(v)
  if (rgb) {
    const parts = rgb.slice(1, 4).map(Number)
    if (parts.some((n) => n > 255)) return null
    return `#${parts.map((n) => n.toString(16).padStart(2, "0")).join("")}`
  }
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v)
  if (!hex) return null
  const digits = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1]
  return `#${digits}`
}

// A saved line color (palette key or hex) as a hex, or null.
export const colorValue = (value: string) => paletteHex(value) ?? normalizeHex(value)
