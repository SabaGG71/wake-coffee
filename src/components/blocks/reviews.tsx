import { StarIcon } from "lucide-react"
import { CARD, Heading, OUTLINED, Section, columnsFor, type SectionProps } from "@/components/section"
import { Postcards } from "@/components/blocks/postcards"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import { boxSurface } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

type Data = BlockData<"reviews">
type Shown = Data["quotes"][number] & { index: number }

function Text({ k, quote }: { k: string; quote: Shown }) {
  return (
    <>
      “<span {...cms(k, `quotes.${quote.index}.text`)}>{quote.text}</span>”
    </>
  )
}

function Who({ k, quote, className }: { k: string; quote: Shown; className?: string }) {
  if (!quote.name && !quote.detail) return null
  return (
    <figcaption className={cn("text-[0.9375rem] leading-snug", className)}>
      {quote.name && (
        <span className="block font-heading font-bold text-ink" {...cms(k, `quotes.${quote.index}.name`)}>
          {quote.name}
        </span>
      )}
      {quote.detail && (
        <span className="mt-0.5 block text-slate" {...cms(k, `quotes.${quote.index}.detail`)}>
          {quote.detail}
        </span>
      )}
    </figcaption>
  )
}

function Rating({ k, rating }: { k: string; rating: string }) {
  if (!rating) return null
  return (
    <p className="on-light mt-6 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-4 py-1.5 font-heading text-[0.9375rem] font-bold text-ink">
      <StarIcon className="size-4 fill-gold stroke-ink stroke-2" aria-hidden />
      <span {...cms(k, "rating")}>{rating}</span>
    </p>
  )
}

function Big({ k, quotes }: { k: string; quotes: Shown[] }) {
  return (
    <div className={cn("grid gap-12 md:gap-16", quotes.length > 1 && "md:grid-cols-2")}>
      {quotes.map((quote) => (
        <figure key={quote.index}>
          <div className="h-1 w-16 rounded-full bg-gold" />
          <blockquote className="mt-6 font-heading text-[clamp(1.375rem,2.4vw,1.875rem)] leading-[1.3] font-semibold tracking-[-0.015em] text-ink">
            <Text k={k} quote={quote} />
          </blockquote>
          <Who k={k} quote={quote} className="mt-5" />
        </figure>
      ))}
    </div>
  )
}

function Cards({ k, s, quotes }: { k: string; s: Data; quotes: Shown[] }) {
  return (
    <ul className={cn("grid gap-6 lg:gap-7", columnsFor(s.columns, quotes.length))}>
      {quotes.map((quote) => (
        <li key={quote.index}>
          <figure className={cn(CARD, "flex h-full flex-col p-6 sm:p-8")} style={boxSurface(s.boxColor)}>
            <span aria-hidden className={cn(OUTLINED, "h-9 text-[5rem] leading-[0.95]")}>
              “
            </span>
            <blockquote className="mt-4 mb-7 text-[1.0625rem] leading-[1.65] text-ink">
              <span {...cms(k, `quotes.${quote.index}.text`)}>{quote.text}</span>
            </blockquote>
            <Who k={k} quote={quote} className="mt-auto border-t border-ink/15 pt-5" />
          </figure>
        </li>
      ))}
    </ul>
  )
}

// The first review as big as a heading, the others small under it.
function One({ k, quotes: [first, ...rest] }: { k: string; quotes: Shown[] }) {
  return (
    <>
      <figure className="mx-auto max-w-4xl text-center">
        <span aria-hidden className={cn(OUTLINED, "mx-auto block h-12 text-[7rem] leading-[0.95]")}>
          “
        </span>
        <blockquote className="mt-6 font-heading text-[clamp(1.625rem,3.8vw,3.125rem)] leading-[1.18] font-bold tracking-[-0.025em] text-balance text-ink">
          <span {...cms(k, `quotes.${first.index}.text`)}>{first.text}</span>
        </blockquote>
        <Who k={k} quote={first} className="mt-8" />
      </figure>
      {rest.length > 0 && (
        <div className={cn("mt-16 grid gap-10 border-t-2 border-ink pt-10", columnsFor("3", rest.length), rest.length === 1 && "mx-auto max-w-3xl text-center")}>
          {rest.map((quote) => (
            <figure key={quote.index}>
              <blockquote className="text-[1.0625rem] leading-[1.65] text-ink">
                <Text k={k} quote={quote} />
              </blockquote>
              <Who k={k} quote={quote} className="mt-4" />
            </figure>
          ))}
        </div>
      )}
    </>
  )
}

export function Reviews({ k, s, site }: SectionProps<Data>) {
  const quotes = s.quotes.map((q, index) => ({ ...q, index })).filter((q) => q.text)
  if (!quotes.length && !site.editing) return null
  const heading = (
    <>
      <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
      <Rating k={k} rating={s.rating} />
    </>
  )
  const headed = Boolean(s.eyebrow || s.title || s.rating)

  if (s.design === "photo") {
    return (
      <Section k={k} s={s} site={site} className="py-20 lg:py-28">
        <div className="shell grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <Photo
            image={s.photo}
            edit={mark(k, "photo")}
            label="A photo from the event"
            sizes="(min-width: 1024px) 34rem, 92vw"
            still={site.still}
            tone="tile"
            className={cn("mx-auto aspect-[4/5] w-full max-w-[34rem] rounded-[1.75rem] border-2 border-ink hard-shadow lg:mx-0", s.photoSide === "right" && "lg:order-last lg:justify-self-end")}
          />
          <div>
            {heading}
            {quotes.map((quote, i) => (
              <figure key={quote.index} className={cn(i > 0 ? "mt-8 border-t border-ink/15 pt-8" : headed && "mt-8")}>
                <blockquote
                  className={cn(
                    "text-ink",
                    i ? "text-[1.0625rem] leading-[1.65]" : "font-heading text-[clamp(1.5rem,2.7vw,2.25rem)] leading-[1.25] font-bold tracking-[-0.02em]",
                  )}
                >
                  <Text k={k} quote={quote} />
                </blockquote>
                <Who k={k} quote={quote} className={i ? "mt-3" : "mt-5"} />
              </figure>
            ))}
          </div>
        </div>
      </Section>
    )
  }

  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-24">
      <div className="shell">
        {headed && <div className={cn("mb-10", s.title && "lg:mb-12", s.design === "one" && "text-center")}>{heading}</div>}
        {!quotes.length ? (
          <p className="text-slate">No reviews here yet, so visitors don’t see this section. Add the first one in the panel.</p>
        ) : s.design === "postcards" ? (
          <Postcards k={k} quotes={quotes} color={s.boxColor} site={site} />
        ) : s.design === "cards" ? (
          <Cards k={k} s={s} quotes={quotes} />
        ) : s.design === "one" ? (
          <One k={k} quotes={quotes} />
        ) : (
          <Big k={k} quotes={quotes} />
        )}
      </div>
    </Section>
  )
}
