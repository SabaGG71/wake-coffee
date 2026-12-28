import { Heading, SMALL_FRAMES, Section, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import type { SectionData } from "@/cms/sections"
import { cms, cmsList, mark } from "@/cms/visual"

type Data = BlockData<"gallery">
type Item = Data["items"][number] & { index: number }

const SPANS: Record<string, string> = { big: "col-span-2 row-span-2", tall: "row-span-2", wide: "col-span-2", "": "" }
const COLUMNS: Record<string, string> = { "2": "", "3": "lg:grid-cols-3", "4": "lg:grid-cols-4" }

// Photos of different sizes that fit together; a line about one sits on it.
function Mosaic({ k, items, still }: { k: string; items: Item[]; still?: boolean }) {
  return (
    <div {...cmsList(mark(k, "items"), "grid")} className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:auto-rows-[16rem] lg:grid-cols-4">
      {items.map((item) => (
        <figure key={item.index} className={cn("relative", SPANS[item.span])}>
          <Photo
            image={item.image}
            edit={mark(k, `items.${item.index}.image`)}
            label={item.image.alt}
            sizes={item.span === "big" || item.span === "wide" ? "(min-width: 1024px) 40rem, 92vw" : "(min-width: 1024px) 20rem, 46vw"}
            still={still}
            className="size-full rounded-2xl border-2 border-ink"
          />
          {item.caption && (
            <figcaption className="on-light absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-lg border-2 border-ink bg-white px-3 py-1 text-sm leading-snug font-semibold text-ink">
              <span {...cms(k, `items.${item.index}.caption`)}>{item.caption}</span>
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}

function Even({ k, s, items, still }: { k: string; s: Data; items: Item[]; still?: boolean }) {
  const tall = s.design === "tall"
  return (
    <div
      {...cmsList(mark(k, "items"), "grid", tall ? "3 / 4" : "4 / 3")}
      className={cn("grid gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8", items.length > 1 && "grid-cols-2", COLUMNS[String(Math.min(Number(s.columns) || 3, Math.max(items.length, 2)))])}
    >
      {items.map((item) => (
        <figure key={item.index}>
          <Photo
            image={item.image}
            edit={mark(k, `items.${item.index}.image`)}
            label={item.image.alt}
            sizes={s.columns === "2" ? "(min-width: 1024px) 40rem, 46vw" : "(min-width: 1024px) 27rem, 46vw"}
            still={still}
            className={cn("w-full rounded-2xl", tall ? "aspect-[3/4]" : "aspect-[4/3]", SMALL_FRAMES[s.photoFrame])}
          />
          {item.caption && (
            <figcaption className="mt-4 text-[1.0625rem] leading-snug font-semibold text-ink">
              <span {...cms(k, `items.${item.index}.caption`)}>{item.caption}</span>
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}

// Tall round-ended photos, each a little higher or lower than the one before.
// Two in a row on phones, the second a step down, an odd last one lying down.
function Wavy({ k, s, items, still }: { k: string; s: Data; items: Item[]; still?: boolean }) {
  const inRow = items.length > 6 ? Math.ceil(items.length / 2) : Math.max(items.length, 1)
  const drop = (i: number) => (inRow < 3 ? 0 : (1 - Math.cos(((i % inRow) / (inRow - 1)) * 2 * Math.PI)) / 2)
  return (
    <div
      {...cmsList(mark(k, "items"), "grid", "1 / 2")}
      className={cn("grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-5 lg:grid-cols-[repeat(var(--in-row),minmax(0,1fr))] lg:pb-24", items.length % 2 === 0 && "max-lg:pb-8")}
      style={{ "--in-row": inRow } as React.CSSProperties}
    >
      {items.map((item, i) => (
        <figure key={item.index} className="group max-lg:even:translate-y-8 max-lg:odd:last:col-span-2 max-lg:odd:last:mt-8 lg:translate-y-(--drop)" style={{ "--drop": `${(drop(i) * 6).toFixed(2)}rem` } as React.CSSProperties}>
          <Photo
            image={item.image}
            edit={mark(k, `items.${item.index}.image`)}
            label={item.image.alt}
            sizes="(min-width: 1024px) 16rem, 46vw"
            still={still}
            className={cn("aspect-[3/5] w-full rounded-full max-lg:group-odd:group-last:aspect-[2/1] lg:aspect-[1/2]", SMALL_FRAMES[s.photoFrame])}
          />
          {item.caption && (
            <figcaption className="mt-4 text-center text-[1.0625rem] leading-snug font-semibold text-ink">
              <span {...cms(k, `items.${item.index}.caption`)}>{item.caption}</span>
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}

function Grid({ k, s, site }: SectionProps<Data>) {
  const items = s.items.map((item, index) => ({ ...item, index })).filter((item) => item.image.src)
  if (s.design === "wave") return <Wavy k={k} s={s} items={items} still={site.still} />
  return s.design === "mosaic" ? <Mosaic k={k} items={items} still={site.still} /> : <Even k={k} s={s} items={items} still={site.still} />
}

export function Gallery({ k, s, site }: SectionProps<Data>) {
  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-28">
      <div className="shell">
        {(s.eyebrow || s.title) && (
          <div className="mb-12">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
          </div>
        )}
        <Grid k={k} s={s} site={site} />
      </div>
    </Section>
  )
}

// The one on the home page, with the Instagram handle beside its heading.
export function HomeGallery({ k, s, site }: SectionProps<SectionData<"home.gallery">>) {
  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-28">
      <div className="shell">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
          </div>
          {site.contact.instagram && (
            <p className="shrink-0 text-[1.0625rem] text-slate">
              <span {...cms(k, "instagramLine")}>{s.instagramLine}</span> <span className="font-semibold text-ink">{site.contact.instagram}</span>
            </p>
          )}
        </div>
        <Grid k={k} s={s} site={site} />
      </div>
    </Section>
  )
}
