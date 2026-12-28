import { Section, Spark, type SectionProps } from "@/components/section"
import type { SectionData } from "@/cms/sections"

// The running strip from Wavy's design. Two copies so the loop is seamless.
export function Ticker({ k, s, site }: SectionProps<SectionData<"home.ticker">>) {
  const lines = s.items.map((item) => item.text).filter(Boolean)
  if (!lines.length && !site.editing) return null
  return (
    <Section k={k} s={s} site={site} className="overflow-hidden py-4">
      <div className="flex w-max animate-[ticker_48s_linear_infinite] motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 items-center">
            {lines.map((line, i) => (
              <li key={i} className="flex items-center gap-8 pr-8 text-[0.8125rem] font-semibold tracking-[0.16em] whitespace-nowrap uppercase">
                {line}
                <Spark className={i % 2 ? "text-seafoam" : "text-gold"} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </Section>
  )
}
