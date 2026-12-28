import Image from "next/image"
import { Anchor, BIG_CARD, CARD, Heading, OUTLINED, Section, columnsFor, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import type { BlockData, Point } from "@/cms/blocks"
import { hrefOf } from "@/cms/links"
import { boxSurface } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

type Props = SectionProps<BlockData<"cards">>

// The title and the line of a point. With somewhere to go, the title is a link
// and the whole box around it works too (not in the editor, where a click on
// the line means the line).
function Words({ k, site, item, i, title }: { k: string; site: Props["site"]; item: Point; i: number; title: string }) {
  const href = hrefOf(item.link ?? "", site)
  const words = <span {...cms(k, `items.${i}.title`)}>{item.title}</span>
  return (
    <>
      {item.title && (
        <h3 className={cn("font-heading font-bold", title, !href && "text-ink")}>
          {href ? (
            <Anchor href={href} className={cn("text-teal-deep link-underline", !site.editing && "after:absolute after:inset-0")}>
              {words}
            </Anchor>
          ) : (
            words
          )}
        </h3>
      )}
      {item.line && (
        <p className="mt-1.5 text-[1.0625rem] leading-relaxed text-slate" {...cms(k, `items.${i}.line`)}>
          {item.line}
        </p>
      )}
    </>
  )
}

function Rows({ k, s, site }: Props) {
  return (
    <div className="shell grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
      <div>
        <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
        <Intro k={k} s={s} />
      </div>
      <ul className="self-start border-t-2 border-ink">
        {s.items.map((item, i) => (
          <li key={i} className="relative border-b border-ink/15 py-6">
            <Words k={k} site={site} item={item} i={i} title="text-xl tracking-[-0.01em] sm:text-2xl" />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Intro({ k, s, className }: Pick<Props, "k" | "s"> & { className?: string }) {
  if (!s.intro) return null
  return (
    <p className={cn("mt-5 max-w-2xl text-lg leading-[1.7] text-slate", className)} {...cms(k, "intro")}>
      {s.intro}
    </p>
  )
}

function Item({ k, s, site, item, i }: Props & { item: Point; i: number }) {
  if (s.design === "photos") {
    const photo = item.image?.src
    return (
      <li className={cn(CARD, "relative overflow-hidden")} style={boxSurface(s.boxColor)}>
        {(photo || site.editing) && (
          <Photo
            image={item.image ?? { src: "", alt: "" }}
            edit={mark(k, `items.${i}.image`)}
            label={item.title}
            sizes="(min-width: 1024px) 27rem, (min-width: 640px) 46vw, 92vw"
            still={site.still}
            tone="tile"
            className="aspect-[4/3] border-b-2 border-(--frame)"
          />
        )}
        <div className="p-6 sm:p-7">
          <Words k={k} site={site} item={item} i={i} title="text-[1.375rem] leading-tight tracking-[-0.015em]" />
        </div>
      </li>
    )
  }
  if (s.design === "boxes") {
    return (
      <li className={cn(CARD, "relative p-6 sm:p-7")} style={boxSurface(s.boxColor)}>
        <Words k={k} site={site} item={item} i={i} title="text-xl leading-tight tracking-[-0.01em]" />
      </li>
    )
  }
  if (s.design === "steps") {
    return (
      <li className="relative">
        <span aria-hidden className={cn(OUTLINED, "mb-6 block text-6xl leading-none")}>
          0{i + 1}
        </span>
        <Words k={k} site={site} item={item} i={i} title="text-[1.375rem] tracking-[-0.015em]" />
      </li>
    )
  }
  return (
    <li className="relative">
      <div className="mb-4 h-1 w-12 rounded-full bg-gold" />
      <Words k={k} site={site} item={item} i={i} title="text-xl" />
    </li>
  )
}

// The card a café stamps with every coffee: one stamp for each step, and the
// mascot on the last.
const TILTS = ["-rotate-6", "rotate-3", "-rotate-3", "rotate-6"]

function StampCard({ k, s, site }: Props) {
  const mascot = findBrand("mascot")
  const count = s.items.length
  const inRow = count === 1 ? 1 : count === 2 || count === 4 ? 2 : 3
  return (
    <div className="shell">
      <div className={cn(BIG_CARD, "grid gap-x-14 gap-y-10 p-7 sm:p-10 lg:grid-cols-[1fr_1.9fr] lg:items-center lg:p-14")} style={boxSurface(s.boxColor)}>
        <div>
          <Heading k={k} eyebrow={s.eyebrow} title={s.title} size="display text-[length:calc(clamp(2rem,3.6vw,2.875rem)*var(--heading,1))]" />
          <Intro k={k} s={s} />
        </div>
        <ol className={cn("grid gap-x-8 gap-y-8 sm:gap-y-10", ["", "", "sm:grid-cols-2", "sm:grid-cols-3"][inRow])}>
          {s.items.map((item, i) => {
            const last = i === count - 1 && count > 1
            return (
              <li key={i} className="relative flex items-start gap-5 sm:block">
                {/* To the next stamp in the row. */}
                {!last && (i + 1) % inRow !== 0 && <span aria-hidden className="absolute top-14 -right-8 left-32 border-t-2 border-dashed border-ink/35 max-sm:hidden" />}
                <span
                  aria-hidden
                  className={cn(
                    "relative flex size-[4.5rem] shrink-0 items-center justify-center rounded-full border-2 border-(--wake-ink) sm:size-28",
                    TILTS[i % TILTS.length],
                    last ? "bg-(--wake-gold)" : "bg-(--wake-teal-deep)",
                  )}
                >
                  <span className={cn("absolute inset-1 rounded-full border-2 border-dashed sm:inset-1.5", last ? "border-(--wake-ink)/45" : "border-white/65")} />
                  {last && mascot ? (
                    <Image src={mascot} alt="" width={801} height={900} sizes="96px" className="h-11 w-auto sm:h-[4.75rem]" />
                  ) : (
                    <span className="font-heading text-3xl font-extrabold tracking-[-0.04em] text-white sm:text-5xl">{i + 1}</span>
                  )}
                </span>
                <div className="sm:mt-6">
                  <Words k={k} site={site} item={item} i={i} title="text-xl leading-tight tracking-[-0.01em]" />
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

// A sign that hangs from the section above it.
function Sign({ k, s, site }: Props) {
  return (
    <div className="shell">
      <div className="relative mx-auto max-w-5xl">
        {["left-[12%]", "right-[12%]"].map((side) => (
          <span key={side} aria-hidden className={cn("absolute -top-60 z-10 h-[16.25rem] w-1 bg-(--wake-ink)", side)}>
            <span className="absolute -bottom-2 -left-1.5 size-4 rounded-full border-2 border-(--wake-ink) bg-(--wake-gold)" />
          </span>
        ))}
        <div className={cn(BIG_CARD, "px-6 pt-16 pb-9 sm:px-12 sm:pt-20 sm:pb-12 lg:px-16")} style={boxSurface(s.boxColor)}>
          <div className="mx-auto max-w-3xl text-center">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
            <Intro k={k} s={s} className="mx-auto" />
          </div>
          <ul className={cn("mt-10 grid gap-x-14 lg:mt-12", s.items.length > 1 && "sm:grid-cols-2")}>
            {s.items.map((item, i) => (
              <li key={i} className={cn("relative border-t-2 border-dashed border-ink/25 py-5", i === s.items.length - 1 && i % 2 === 0 && i > 0 && "sm:col-span-2 sm:text-center")}>
                <Words k={k} site={site} item={item} i={i} title="text-[1.375rem] leading-tight tracking-[-0.015em]" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

// Each photo as a cup on its saucer, seen from above: close up, the coffee fills it.
function Cup({ k, s, site, item, i }: Props & { item: Point; i: number }) {
  return (
    <li className="relative flex items-center gap-6 sm:block sm:text-center">
      <div className="w-32 shrink-0 sm:mx-auto sm:w-full sm:max-w-[18rem]">
        <div className="relative aspect-square rounded-full border-2 border-(--wake-ink) shadow-[6px_6px_0_0_var(--wake-ink)]" style={boxSurface(s.boxColor)}>
          <span aria-hidden className="absolute inset-[6.5%] rounded-full border-2 border-ink/15" />
          <span aria-hidden className="absolute top-1/2 left-1/2 h-[10%] w-[46%] origin-left -translate-y-1/2 rotate-[36deg] rounded-full border-2 border-(--wake-ink) bg-white" />
          <span className="absolute inset-[15%] rounded-full border-2 border-(--wake-ink) bg-white p-[4.5%]">
            <Photo
              image={item.image ?? { src: "", alt: "" }}
              edit={mark(k, `items.${i}.image`)}
              label=""
              sizes={s.photoZoom === "close" ? "(min-width: 640px) 26rem, 12rem" : "(min-width: 640px) 13rem, 6rem"}
              still={site.still}
              close={s.photoZoom === "close"}
              tone="tile"
              className="size-full rounded-full border-2 border-(--wake-ink)"
            />
          </span>
        </div>
      </div>
      <div className="sm:mt-7">
        <Words k={k} site={site} item={item} i={i} title="text-[1.375rem] leading-tight tracking-[-0.015em]" />
      </div>
    </li>
  )
}

// Two or three choices side by side, with "or" between them.
function Pair({ k, s, site }: Props) {
  const three = s.items.length > 2
  return (
    <ul className={cn(BIG_CARD, "mt-12 grid", s.items.length > 1 && (three ? "md:grid-cols-3" : "md:grid-cols-2"))} style={boxSurface(s.boxColor)}>
      {s.items.map((item, i) => (
        <li key={i} className={cn("relative", i > 0 && "border-(--frame) max-md:border-t-2 md:border-l-2", three && i > 2 && "md:border-t-2")}>
          <div className="relative border-b-2 border-(--frame)">
            <Photo
              image={item.image ?? { src: "", alt: "" }}
              edit={mark(k, `items.${i}.image`)}
              label={item.title}
              sizes="(min-width: 1344px) 40rem, (min-width: 768px) 50vw, 92vw"
              still={site.still}
              tone="tile"
              className={three ? "aspect-[4/3]" : "aspect-[4/3] md:aspect-[16/10]"}
            />
            {i > 0 && s.between && (
              <span
                className={cn(
                  "on-light absolute z-10 flex size-16 -translate-1/2 items-center justify-center rounded-full border-2 border-ink bg-gold font-heading text-xl leading-none font-extrabold text-ink max-md:top-0 max-md:left-1/2 md:top-1/2 md:left-[-1px] md:size-20 md:text-2xl",
                  three && i % 3 === 0 && "md:hidden",
                )}
                {...(i === 1 && cms(k, "between"))}
              >
                {s.between}
              </span>
            )}
          </div>
          <div className={cn("p-6 sm:p-8", s.between && i < s.items.length - 1 && "max-md:pb-14")}>
            <Words k={k} site={site} item={item} i={i} title="text-[1.625rem] leading-tight tracking-[-0.02em]" />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Points(props: Props) {
  const { k, s, site } = props
  const boxed = s.design === "boxes" || s.design === "photos"
  const List = s.design === "steps" ? "ol" : "ul"
  const Whole = { rows: Rows, stamps: StampCard, board: Sign }[s.design]
  return (
    <Section k={k} s={s} site={site} className={cn("py-20 lg:py-28", s.design === "board" && "overflow-clip")}>
      {Whole ? (
        <Whole {...props} />
      ) : (
        <div className="shell">
          <div className="max-w-3xl">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
            <Intro k={k} s={s} />
          </div>
          {s.design === "pair" ? (
            <Pair {...props} />
          ) : (
            <List className={cn("mt-12 grid", boxed ? "gap-6 lg:gap-7" : "gap-10", columnsFor(s.columns, s.items.length))}>
              {s.items.map((item, i) => (s.design === "cups" ? <Cup key={i} {...props} item={item} i={i} /> : <Item key={i} {...props} item={item} i={i} />))}
            </List>
          )}
        </div>
      )}
    </Section>
  )
}
