import type { CSSProperties } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { isBlockKey } from "@/cms/layout"
import { anchorFor } from "@/cms/links"
import type { Site } from "@/cms/rows"
import type { ImageValue } from "@/cms/types"
import { surface } from "@/cms/surface"
import { cms, cmsSection } from "@/cms/visual"

// The pieces every section is made of. A section only draws what it's given
// and loads nothing itself, so the site (on the server) and the editor (in the
// browser, with every change) show exactly the same thing.

export type SectionProps<D> = {
  // What its marks start with: "home.hero", "block.1a2b3c4d" (src/cms/visual.ts).
  k: string
  // What it says and how it looks.
  s: D
  site: Site
}

// A section can have parts with fields of their own: the tea board beside the classics.
export type Part<D> = { k: string; s: D }

// The id of a part, for the links of the section bar. A copy on another page has none.
export const partId = (k: string, site: Site, id: string) => (site.still || k.startsWith("block.") ? undefined : id)

type Look = { background?: string; headingSize?: string; space?: string }

const SCALE: Record<string, string> = { small: "0.8", large: "1.2" }

// "Room above and below" (src/app/globals.css), when it isn't the usual.
export const roomOf = (s: Look) => (s.space && s.space !== "normal" ? { "data-space": s.space } : undefined)

// The outer element: the background goes from edge to edge, the content sits in
// a `shell` inside. `anchor` is the section's own id; a copy of it on another
// page is found by its key instead. With `bleed` something in it touches the
// edge of the section, so the part with the words has the room (roomOf).
export function Section({ k, s, site, anchor, bleed, className, children }: { k: string; s: Look; site: Site; anchor?: string; bleed?: boolean; className?: string; children: React.ReactNode }) {
  const scale = SCALE[s.headingSize ?? ""]
  const colors = surface(s.background)
  return (
    <section
      id={site.still ? undefined : isBlockKey(k) ? anchorFor(k) : anchor}
      {...cmsSection(k)}
      {...(!bleed && roomOf(s))}
      style={{ ...colors, ...(colors && { "--around": "var(--color-ink)" }), ...(scale && { "--heading": scale }) } as CSSProperties}
      className={className}
    >
      {children}
    </section>
  )
}

export const H2 = "display text-[length:calc(clamp(2.25rem,4.6vw,3.75rem)*var(--heading,1))]"

// The small line and the heading. An empty one leaves no gap.
export function Heading({ k, eyebrow, title, size = H2, className }: { k: string; eyebrow?: string; title: string; size?: string; className?: string }) {
  return (
    <>
      {eyebrow && (
        <p className="eyebrow" {...cms(k, "eyebrow")}>
          {eyebrow}
        </p>
      )}
      {title && (
        <h2 className={cn(size, "not-first:mt-4", className)} {...cms(k, "title")}>
          {title}
        </h2>
      )}
    </>
  )
}

// Pages of the site open without a reload; "#quote" and "tel:" are plain links.
export function Anchor({ href, ...props }: { href: string } & Omit<React.ComponentProps<"a">, "href">) {
  return href.startsWith("/") ? <Link href={href} {...props} /> : <a href={href} {...props} />
}

// A button with a field for its words. Nothing without words or somewhere to go.
export function Action({ k, field, label, href, look, className }: { k: string; field: string; label: string; href: string | null; look?: string; className?: string }) {
  if (!label || !href) return null
  return (
    <Button asChild size="xl" variant={look === "line" ? "line" : "default"} className={className}>
      <Anchor href={href}>
        <span {...cms(k, field)}>{label}</span>
      </Anchor>
    </Button>
  )
}

export function TextLink({ k, field, label, href, className }: { k: string; field: string; label: string; href: string | null; className?: string }) {
  if (!label || !href) return null
  return (
    <Anchor href={href} className={cn("text-[1.0625rem] font-semibold text-teal-deep link-underline", className)}>
      <span {...cms(k, field)}>{label}</span>
    </Anchor>
  )
}

// ---- Photos --------------------------------------------------------------------

// A design made around a photo keeps a place for it in the editor until there is
// one. Visitors never see an empty place.
export const hasPlace = (image: ImageValue, site: Site) => Boolean(image.src || site.editing || site.still)

export const PHOTO_SHAPES: Record<string, string> = {
  tall: "aspect-[4/5] rounded-[1.75rem]",
  square: "aspect-square rounded-[1.75rem]",
  wide: "aspect-[5/4] rounded-[1.75rem]",
  arch: "aspect-[4/5] rounded-t-full rounded-b-[1.75rem]",
}
export const PHOTO_FRAMES: Record<string, string> = {
  shadow: "border-2 border-ink hard-shadow",
  line: "border-2 border-ink",
  none: "",
}
export const SMALL_FRAMES: Record<string, string> = {
  shadow: "border-2 border-ink shadow-[6px_6px_0_0_var(--color-ink)]",
  line: "border-2 border-ink",
  none: "",
}

// A white (or colored) card with the ink outline (boxSurface in src/cms/surface.ts).
export const CARD = "on-light rounded-[1.5rem] border-2 border-(--frame) shadow-[6px_6px_0_0_var(--frame)]"
export const BIG_CARD = "on-light overflow-hidden rounded-[1.75rem] border-2 border-(--frame) shadow-[10px_10px_0_0_var(--frame)]"

// Up to four short points, a gold line over each.
export function ShortPoints({ k, field, items, className }: { k: string; field: string; items: { title: string; line: string }[]; className?: string }) {
  if (!items.length) return null
  return (
    <ul className={cn("grid gap-6 text-left", items.length > 1 && (items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"), className)}>
      {items.map((item, i) => (
        <li key={i}>
          <div className="h-1 w-12 rounded-full bg-gold" />
          <h3 className="mt-4 font-heading text-lg font-bold text-ink" {...cms(k, `${field}.${i}.title`)}>
            {item.title}
          </h3>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-slate" {...cms(k, `${field}.${i}.line`)}>
            {item.line}
          </p>
        </li>
      ))}
    </ul>
  )
}

// How many in a row on a computer, never more than there are.
const COLUMNS: Record<number, string> = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
}
export const columnsFor = (wanted: string, count: number) => COLUMNS[Math.max(1, Math.min(Number(wanted) || 3, count))]

// Gold with an ink outline, after Wavy's "SMASH.": step numbers, quote marks.
export const OUTLINED = "font-heading font-extrabold tracking-[-0.04em] text-gold [paint-order:stroke_fill] [-webkit-text-stroke:3px_var(--color-ink)]"

// The spark between the lines of the running strip.
export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4 shrink-0", className)} aria-hidden>
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
