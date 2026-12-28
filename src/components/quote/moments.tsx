import { Section, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { isBlockKey } from "@/cms/layout"
import type { SectionData } from "@/cms/sections"
import { cms, cmsList, mark } from "@/cms/visual"

// Real event photos under the form: what the quote turns into.
export function Moments({ k, s, site }: SectionProps<SectionData<"quote.moments">>) {
  const items = s.items.map((m, index) => ({ ...m, index })).filter((m) => m.image.src)
  if (!items.length) return null

  return (
    // Right under the form on the quote page. A copy can be anywhere.
    <Section k={k} s={s} site={site} className={cn("pb-20 lg:pb-28", isBlockKey(k) && "pt-20 lg:pt-28")}>
      <div className="shell">
        <h2 className="display max-w-2xl text-[length:calc(clamp(1.875rem,3.6vw,2.75rem)*var(--heading,1))]" {...cms(k, "title")}>
          {s.title}
        </h2>
        <ul {...cmsList(mark(k, "items"), "grid", "3 / 4")} className="mt-8 grid grid-cols-3 gap-3 sm:gap-6 lg:mt-10 lg:gap-8">
          {items.map((m) => (
            <li key={m.index}>
              <Photo
                image={m.image}
                edit={mark(k, `items.${m.index}.image`)}
                label={m.caption}
                sizes="(min-width: 1024px) 26rem, 31vw"
                still={site.still}
                tone="tile"
                className="aspect-[3/4] rounded-xl border-2 border-ink shadow-[4px_4px_0_0_var(--color-ink)] sm:rounded-[1.5rem] sm:shadow-[6px_6px_0_0_var(--color-ink)] lg:aspect-[4/5]"
              />
              {m.caption && (
                <p className="mt-3 font-heading text-sm font-bold text-ink sm:mt-4 sm:text-base" {...cms(k, `items.${m.index}.caption`)}>
                  {m.caption}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}
