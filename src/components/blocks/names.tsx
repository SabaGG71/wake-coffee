import { Section, Spark, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import { cms, mark } from "@/cms/visual"

// Who they've worked with, as big plain names or as logos on white tiles, so
// any logo can be read on any background.
export function Names({ k, s, site }: SectionProps<BlockData<"names">>) {
  const items = s.items.map((item, index) => ({ ...item, index })).filter((item) => item.name || item.logo?.src)
  if (!items.length && !site.editing) return null
  const center = s.align === "center"
  return (
    <Section k={k} s={s} site={site} className="py-14 lg:py-20">
      <div className={cn("shell", center && "text-center")}>
        {s.title && (
          <h2 className="eyebrow" {...cms(k, "title")}>
            {s.title}
          </h2>
        )}
        {!items.length ? (
          <p className="mt-4 text-slate">No names here yet, so visitors don’t see this section. Add the first one in the panel.</p>
        ) : s.design === "logos" ? (
          <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
            {items.map((item) => (
              <li key={item.index} className="on-light flex h-24 items-center justify-center rounded-2xl border-2 border-ink bg-white p-4 text-center sm:h-28">
                {item.logo?.src ? (
                  <Photo
                    image={{ ...item.logo, alt: item.logo.alt || item.name }}
                    edit={mark(k, `items.${item.index}.logo`)}
                    label={item.name}
                    sizes="12rem"
                    still={site.still}
                    whole
                    className="size-full"
                  />
                ) : (
                  <span className="font-heading leading-tight font-bold text-ink" {...cms(k, `items.${item.index}.name`)}>
                    {item.name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <ul className={cn("mt-5 flex flex-col gap-x-5 gap-y-2 sm:flex-row sm:flex-wrap sm:items-center", center && "items-center sm:justify-center")}>
            {items.map((item, i) => (
              <li key={item.index} className="flex items-center gap-5 font-heading text-[clamp(1.375rem,2.6vw,2.125rem)] leading-tight font-bold tracking-[-0.02em] text-ink">
                <span {...cms(k, `items.${item.index}.name`)}>{item.name || item.logo?.alt}</span>
                {i < items.length - 1 && <Spark className="hidden text-gold sm:block" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  )
}
