import { ServiceMap } from "@/components/home/service-map"
import { BIG_CARD, Heading, Section, TextLink, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import { counties } from "@/content/area"
import { RichText } from "@/cms/rich"
import type { SectionData } from "@/cms/sections"
import { boxSurface } from "@/cms/surface"
import { mark } from "@/cms/visual"

// Split card with the map, after the "Find us" card in Adam's Wavy's design.
export function Area({ k, s, site }: SectionProps<SectionData<"home.area">>) {
  return (
    <Section k={k} s={s} site={site} anchor="area" className="py-20 lg:py-28">
      <div className="shell">
        <div className={cn(BIG_CARD, "grid lg:grid-cols-[1fr_1.15fr]")} style={boxSurface(s.boxColor)}>
          <div className="p-8 sm:p-12">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} size="display text-[length:calc(clamp(2.1rem,3.8vw,3.25rem)*var(--heading,1))]" />
            <RichText value={s.body} edit={mark(k, "body")} className="mt-5 space-y-4 text-[1.0625rem] leading-[1.7] text-slate" />

            <div className="mt-9 space-y-7">
              {counties.map((county) => (
                <div key={county.name}>
                  <h3 className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase">{county.name}</h3>
                  <ul className="mt-3 flex flex-wrap gap-x-2 gap-y-1.5 font-heading text-[1.0625rem] font-bold text-ink">
                    {county.towns.map((town, i) => (
                      <li key={town} className="flex items-center gap-2">
                        {town}
                        {i < county.towns.length - 1 && (
                          <span className="text-teal" aria-hidden>
                            ·
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <TextLink k={k} field="link" label={s.link} href={site.paths.quote} className="mt-10 inline-block" />
          </div>

          <div className="on-light relative min-h-[26rem] border-t-2 border-ink bg-mint lg:border-t-0 lg:border-l-2">
            <div className="absolute inset-0">{site.still ? <MapPicture /> : <ServiceMap />}</div>
          </div>
        </div>
      </div>
    </Section>
  )
}

// A pin on the water, for the small pictures in the editor.
function MapPicture() {
  return (
    <div className="flex size-full items-center justify-center bg-tile" aria-hidden>
      <svg viewBox="0 0 56 70" className="h-40 w-auto">
        <path d="M28 68C28 68 3 43 3 27a25 25 0 0 1 50 0c0 16-25 41-25 41z" className="fill-teal stroke-ink" strokeWidth="2.5" />
        <circle cx="28" cy="27" r="10" className="fill-paper stroke-ink" strokeWidth="2" />
      </svg>
    </div>
  )
}
