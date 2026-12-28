import Image from "next/image"
import { QuoteForm } from "@/components/quote-form"
import { BIG_CARD, CARD, Section, Spark, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import type { SectionData } from "@/cms/sections"
import { boxSurface } from "@/cms/surface"
import { cms } from "@/cms/visual"

// Label colors for "What one quote covers", the same as the package cards.
const tones: Record<string, string> = {
  teal: "bg-teal text-white",
  gold: "bg-gold text-ink",
  mint: "bg-mint text-teal-deep",
}

// The Wake waves, drawn as a faint repeating line on the mint panel.
const waves =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='26'%3E%3Cpath d='M0 13 Q12 3 24 13 T48 13 T72 13 T96 13' fill='none' stroke='%2321857a' stroke-opacity='.16' stroke-width='2'/%3E%3C/svg%3E\")"

// Wavy's running strip, small, as the header of the form card.
function Strip({ items }: { items: string[] }) {
  return (
    <div className="min-w-0 overflow-hidden border-b-2 border-ink bg-ink py-3 text-white" aria-hidden>
      <div className="flex w-max animate-[ticker_36s_linear_infinite] motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center">
            {items.map((item, i) => (
              <li
                key={i}
                className="flex items-center gap-5 pr-5 text-[0.6875rem] font-semibold tracking-[0.16em] whitespace-nowrap uppercase"
              >
                {item}
                <Spark className={cn("size-3.5", i % 2 ? "text-seafoam" : "text-gold")} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

export function QuoteDesk({ k, s, site }: SectionProps<SectionData<"quote.desk">>) {
  const { contact } = site
  const strip = s.strip.map((line) => line.text).filter(Boolean)
  const mascot = findBrand("mascot")

  return (
    <Section k={k} s={s} site={site} anchor="quote" className="relative overflow-hidden">
      {/* Mint panel behind the form on desktop: from the viewport edge to just left of the card. */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 hidden border-b-2 border-l-2 border-(--wake-ink) lg:block lg:w-[calc((100%_-_min(100%,84rem))/2_+_34rem)]"
        style={{ ...boxSurface(s.boxColor), backgroundImage: waves }}
      />

      <div className="shell relative grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-10 pt-8 pb-16 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_28rem] lg:grid-rows-[auto_1fr] lg:pt-14 lg:pb-20">
        {/* 1. Intro. On phones the form follows straight after it. */}
        <div className="lg:col-start-1 lg:row-start-1">
          <p className="eyebrow" {...cms(k, "eyebrow")}>
            {s.eyebrow}
          </p>
          <h1 className="display mt-5 text-[length:calc(clamp(2.5rem,8vw,3.5rem)*var(--heading,1))] text-ink lg:text-[length:calc(64px*var(--heading,1))]">
            <span {...cms(k, "title")}>{s.title}</span>{" "}
            <span className="text-teal" {...cms(k, "titleAccent")}>
              {s.titleAccent}
            </span>
          </h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-[1.7] text-slate" {...cms(k, "body")}>
            {s.body}
          </p>
        </div>

        {/* 2. The form card, with the mascot walking along its top edge. */}
        <div className="relative mx-auto w-full max-w-[28rem] min-w-0 pt-[5.25rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:self-start">
          {mascot && (
            <Image
              src={mascot}
              alt=""
              width={801}
              height={900}
              preload={!site.still}
              className="absolute top-0 right-7 z-10 h-[5.75rem] w-auto"
            />
          )}
          <div className={cn(BIG_CARD, "bg-white")}>
            {strip.length > 0 && <Strip items={strip} />}
            <div className="p-3 sm:p-5">
              <QuoteForm site={site} />
            </div>
          </div>
        </div>

        {/* 3. What one quote covers, and the phone for people who'd rather call. */}
        <div className="lg:col-start-1 lg:row-start-2 lg:max-w-[38rem]">
          <p className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase" {...cms(k, "coverLabel")}>
            {s.coverLabel}
          </p>
          <ul className="mt-3 border-t-2 border-ink">
            {s.cover.map((item, i) => (
              <li key={i} className="flex items-center gap-4 border-b border-ink/10 py-3.5">
                <span
                  className={cn(
                    "w-[5.5rem] shrink-0 rounded-full border-2 border-ink py-1 text-center text-[0.6875rem] font-bold tracking-[0.14em] uppercase",
                    tones[item.color] ?? tones.teal,
                  )}
                >
                  <span {...cms(k, `cover.${i}.tag`)}>{item.tag}</span>
                </span>
                <span className="text-[1.0625rem] leading-snug text-slate" {...cms(k, `cover.${i}.line`)}>
                  {item.line}
                </span>
              </li>
            ))}
          </ul>

          <div className={cn(CARD, "mt-8 grid gap-6 bg-white p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 sm:p-7")}>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase" {...cms(k, "callLabel")}>
                {s.callLabel}
              </p>
              <a
                href={contact.phoneHref}
                className="mt-1.5 block font-heading text-[1.75rem] font-extrabold tracking-[-0.02em] whitespace-nowrap text-teal-deep transition-colors hover:text-teal"
              >
                {contact.phone}
              </a>
            </div>
            <dl className="grid gap-2 border-t border-ink/10 pt-4 text-[0.9375rem] sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
              <div className="flex gap-2">
                <dt className="text-slate/75">{s.basedLabel}</dt>
                <dd className="font-semibold text-ink">{contact.base}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-slate/75">{s.servingLabel}</dt>
                <dd className="font-semibold text-ink">
                  {contact.region}
                  {"\u00a0· "}
                  {contact.reach}
                </dd>
              </div>
              {contact.instagram && (
                <div className="flex gap-2">
                  <dt className="text-slate/75">{s.instagramLabel}</dt>
                  <dd className="font-semibold text-ink">{contact.instagram}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </Section>
  )
}
