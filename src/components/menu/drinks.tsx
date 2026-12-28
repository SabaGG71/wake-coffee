import { BIG_CARD, CARD, Heading, Section, partId, type Part, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { isBlockKey } from "@/cms/layout"
import type { SectionData } from "@/cms/sections"
import { cms, mark } from "@/cms/visual"
import { Board, BoardTitle, DraftTag, TwoTone, keepDots } from "@/components/menu/bits"

const splitList = (value: string) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

export function Signatures({ k, s, site }: SectionProps<SectionData<"menu.signatures">>) {
  const [star, ...rest] = s.drinks

  return (
    <Section k={k} s={s} site={site} anchor="signatures" className="pt-10 pb-10 lg:pt-14 lg:pb-14">
      <div className="shell">
        <Heading k={k} eyebrow={s.eyebrow} title={s.title} />

        <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-12 lg:gap-7">
          {/* The house signature, big, with the draft tag the Tap Truck shares. */}
          {star && (
            <article className={cn(BIG_CARD, "grid bg-mint sm:grid-cols-[1fr_1.15fr] lg:col-span-7")}>
              <Photo
                image={s.photo}
                edit={mark(k, "photo")}
                label={star.name}
                sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 92vw"
                preload={k === "menu.signatures"}
                still={site.still}
                tone="tile"
                className="aspect-[4/3] border-b-2 border-ink sm:aspect-auto sm:border-r-2 sm:border-b-0"
              />
              <div className="flex flex-col justify-center p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  {star.draft && <DraftTag label={s.draftLabel} />}
                  {s.signatureLabel && (
                    <span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-[0.6875rem] font-bold tracking-[0.14em] text-ink uppercase">
                      {s.signatureLabel}
                    </span>
                  )}
                </div>
                <h3 className="mt-6 font-heading text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance text-ink" {...cms(k, "drinks.0.name")}>
                  <TwoTone name={star.name} accent={star.accent} />
                </h3>
                <p className="mt-4 text-[1.0625rem] leading-[1.7] text-slate" {...cms(k, "drinks.0.line")}>
                  {star.line}
                </p>
              </div>
            </article>
          )}

          <div className="grid gap-6 lg:col-span-5 lg:gap-7">
            {rest.map((drink, i) => {
              const flavors = splitList(drink.flavors)
              return (
                <article key={i} className={cn(CARD, "bg-white p-6")}>
                  {drink.draft && <DraftTag label={s.draftLabel} className="mb-3" />}
                  <h3 className="font-heading text-[1.4375rem] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink" {...cms(k, `drinks.${i + 1}.name`)}>
                    <TwoTone name={drink.name} accent={drink.accent} />
                  </h3>
                  <p className="mt-2 text-[0.9375rem] leading-[1.65] text-slate" {...cms(k, `drinks.${i + 1}.line`)}>
                    {drink.line}
                  </p>
                  {flavors.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Flavors">
                      {flavors.map((flavor) => (
                        <li
                          key={flavor}
                          className="rounded-full bg-mint px-3 py-1 font-heading text-sm font-semibold text-teal-deep"
                        >
                          {flavor}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </Section>
  )
}

type Boards = SectionProps<SectionData<"menu.classics">> & { parts: { tea: Part<SectionData<"menu.tea">> } }

export function ClassicsAndTea({ k, s: classics, site, parts: { tea } }: Boards) {
  return (
    // Right under the signature drinks on the menu page. A copy can be anywhere.
    <Section k={k} s={classics} site={site} className={cn("pb-16 lg:pb-24", isBlockKey(k) && "pt-16 lg:pt-24")}>
      <div className="shell grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-7">
        <Board k={k} id={partId(k, site, "classics")}>
          <BoardTitle k={k} title={classics.title} />
          {/* columns, not grid: the list reads down the first column like the print. */}
          <ul className="mt-2 columns-2 gap-x-6 sm:gap-x-8">
            {classics.drinks.map((drink, i) => (
              <li
                key={i}
                className="break-inside-avoid border-b border-ink/10 py-3.5 font-heading text-[0.9375rem] font-semibold whitespace-nowrap text-ink sm:text-[1.0625rem]"
              >
                <span {...cms(k, `drinks.${i}.name`)}>{drink.name}</span>
                {drink.note && (
                  <span className="ml-1.5 text-sm font-medium text-slate/80" {...cms(k, `drinks.${i}.note`)}>
                    {drink.note}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Board>

        <Board k={tea.k} id={partId(tea.k, site, "tea")} className="bg-sand">
          <BoardTitle k={tea.k} title={tea.s.title} />
          <ul className="mt-2">
            {tea.s.drinks.map((drink, i) => (
              <li key={i} className="border-b border-ink/10 py-3.5 last:border-b-0">
                <p className="font-heading text-[1.0625rem] font-bold text-ink" {...cms(tea.k, `drinks.${i}.name`)}>
                  {drink.name}
                </p>
                {drink.line && (
                  <p className="mt-0.5 text-[0.9375rem] text-slate" {...cms(tea.k, `drinks.${i}.line`)}>
                    {keepDots(drink.line)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Board>
      </div>
    </Section>
  )
}

// A round swatch in the flavour's fruit colours, with a few bubbles: sparkling.
function Swatch({ colors }: { colors: string[] }) {
  const list = colors.length ? colors : ["#bbe2df"]
  const stops = list.map(
    (c, i) => `${c} ${Math.round((i / list.length) * 100)}% ${Math.round(((i + 1) / list.length) * 100)}%`,
  )
  return (
    <span
      aria-hidden
      className="relative block size-12 shrink-0 overflow-hidden rounded-full border-2 border-ink"
      style={{ background: `linear-gradient(160deg, ${stops.join(", ")})` }}
    >
      <span className="absolute top-2 left-2.5 size-2 rounded-full bg-white/85" />
      <span className="absolute top-5 left-6 size-1.5 rounded-full bg-white/75" />
      <span className="absolute bottom-2.5 left-3.5 size-1 rounded-full bg-white/70" />
    </span>
  )
}

export function Riptides({ k, s, site }: SectionProps<SectionData<"menu.riptides">>) {
  return (
    <Section k={k} s={s} site={site} anchor="riptides" className="border-y-2 border-(--wake-ink) py-16 lg:py-24">
      <div className="shell grid items-center gap-10 lg:grid-cols-[1fr_1.75fr] lg:gap-16">
        <div>
          <Heading k={k} eyebrow={s.eyebrow} title={s.title} size="display text-[length:calc(clamp(3.5rem,10vw,6.5rem)*var(--heading,1))]" className="not-first:mt-3" />
          {s.countLine && (
            <p className="mt-4 max-w-sm text-[1.0625rem] leading-[1.7] text-slate">
              {s.countLine.replace("{count}", String(s.flavors.length))}
            </p>
          )}
        </div>

        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
          {s.flavors.map((flavor, i) => (
            <li
              key={i}
              className="on-light flex flex-col gap-4 rounded-2xl border-2 border-ink bg-white p-4 shadow-[4px_4px_0_0_var(--color-ink)] sm:p-5"
            >
              <Swatch colors={flavor.colors} />
              <div>
                <p className="font-heading text-[1.0625rem] leading-tight font-bold text-ink" {...cms(k, `flavors.${i}.name`)}>
                  {flavor.name}
                </p>
                <p className="mt-1 text-sm leading-snug text-slate" {...cms(k, `flavors.${i}.line`)}>
                  {flavor.line}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

export function Seasonal({ k, s, site }: SectionProps<SectionData<"menu.seasonal">>) {
  if (!s.drinks.length) return null
  const right = s.photoSide === "right"

  return (
    <Section k={k} s={s} site={site} anchor="seasonal" className="py-16 lg:py-24">
      <div className={cn("shell grid items-center gap-12 lg:gap-16", right ? "lg:grid-cols-[1.35fr_1fr]" : "lg:grid-cols-[1fr_1.35fr]")}>
        <Photo
          image={s.photo}
          edit={mark(k, "photo")}
          label={s.eyebrow}
          sizes="(min-width: 1024px) 30rem, 92vw"
          still={site.still}
          tone="sand"
          className={cn(
            "mx-auto aspect-[4/3] w-full max-w-[30rem] rounded-[1.75rem] border-2 border-ink hard-shadow sm:aspect-[4/5] lg:mx-0",
            right && "lg:order-2 lg:justify-self-end",
          )}
        />

        <div>
          <Heading k={k} eyebrow={s.eyebrow} title={s.title} size="display text-[length:calc(clamp(2.25rem,4.6vw,3.5rem)*var(--heading,1))]" />
          <ol className="mt-10 border-t-2 border-ink">
            {s.drinks.map((drink, i) => (
              <li
                key={i}
                className={cn("grid gap-1 py-6 sm:grid-cols-[3rem_1fr]", i > 0 && "border-t border-ink/15")}
              >
                <span aria-hidden className="font-heading text-sm font-bold text-teal-deep">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-heading text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em] text-ink" {...cms(k, `drinks.${i}.name`)}>
                    <TwoTone name={drink.name} accent={drink.accent} />
                  </h3>
                  <p className="mt-2 max-w-xl text-[1.0625rem] leading-[1.7] text-slate" {...cms(k, `drinks.${i}.line`)}>
                    {drink.line}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  )
}
