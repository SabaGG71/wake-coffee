import { Heading, Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import type { SectionData } from "@/cms/sections"
import { cms } from "@/cms/visual"

// "One team, one standard, three ways to get it." from Adam's Wake design.
// The three ways are the three Wake places, not the packages, so the brands
// always sit right next to the line. The header pill scrolls here.
export function Family({ k, s, site }: SectionProps<SectionData<"home.family">>) {
  return (
    <Section k={k} s={s} site={site} anchor="family" className="py-14 lg:py-20">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:items-end lg:gap-16">
          <div>
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} size="display text-[length:calc(clamp(2rem,4vw,3rem)*var(--heading,1))]" />
          </div>

          <ul className={cn("grid border-t-2 border-ink", s.brands.length === 2 ? "sm:grid-cols-2" : s.brands.length === 4 ? "sm:grid-cols-4" : s.brands.length > 1 && "sm:grid-cols-3")}>
            {s.brands.map((brand, i) => (
              <li
                key={i}
                className={cn("border-b border-ink/15 py-4 sm:border-b-0 sm:px-5 sm:pt-5 sm:pb-0", i === 0 ? "sm:pl-0" : "sm:border-l sm:border-ink/15")}
              >
                <div className="flex items-baseline justify-between gap-3 sm:block">
                  <h3 className="font-heading text-lg font-bold text-ink" {...cms(k, `brands.${i}.name`)}>
                    {brand.name}
                  </h3>
                  {brand.current && (
                    <span className="shrink-0 text-[0.6875rem] font-semibold tracking-[0.14em] text-teal-deep uppercase sm:mt-1 sm:block">
                      <span {...cms(k, "hereLabel")}>{s.hereLabel}</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[0.9375rem] leading-relaxed text-slate" {...cms(k, `brands.${i}.line`)}>
                  {brand.line}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}
