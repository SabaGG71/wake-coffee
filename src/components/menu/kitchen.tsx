import { Action, Heading, Section, partId, type Part, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import type { SectionData } from "@/cms/sections"
import { cms } from "@/cms/visual"
import { Board, BoardTitle, DietTags, dietCodes, keepDots } from "@/components/menu/bits"

type Dish = { name: string; diet: string; line: string }

function Dishes({ k, dishes, meanings, columns }: { k: string; dishes: Dish[]; meanings: Record<string, string>; columns?: boolean }) {
  return (
    <ul className={columns ? "sm:grid sm:grid-cols-2 sm:gap-x-10" : undefined}>
      {dishes.map((dish, i) => (
        <li
          key={i}
          className={cn(
            "border-b border-ink/10 py-3.5 last:border-b-0 sm:py-4",
            // In two columns the last row has two items: drop the rule under both.
            columns && dishes.length % 2 === 0 && i === dishes.length - 2 && "sm:border-b-0",
          )}
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h4 className="font-heading text-[1.125rem] leading-snug font-bold text-ink" {...cms(k, `dishes.${i}.name`)}>
              {dish.name}
            </h4>
            <DietTags diet={dietCodes(dish.diet)} meanings={meanings} />
          </div>
          {dish.line && (
            <p className="mt-1 text-[0.9375rem] leading-[1.6] text-slate sm:leading-[1.65]" {...cms(k, `dishes.${i}.line`)}>
              {keepDots(dish.line)}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

type Boards = SectionProps<SectionData<"menu.kitchen">> & {
  parts: { salads: Part<SectionData<"menu.salads">>; soup: Part<SectionData<"menu.soup">>; sandwiches: Part<SectionData<"menu.sandwiches">> }
}

export function Kitchen({ k, s, site, parts: { salads, soup, sandwiches } }: Boards) {
  const meanings = Object.fromEntries(s.diets.map((d) => [d.code.trim().toUpperCase(), d.meaning]))

  return (
    <Section k={k} s={s} site={site} className="py-16 lg:py-24">
      <div className="shell">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
          </div>
          {/* Legend for the tags on each dish. */}
          {s.diets.length > 0 && (
            <dl className="flex flex-wrap gap-x-5 gap-y-2 lg:max-w-md lg:justify-end">
              {s.diets.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5 text-sm text-slate">
                  <dt>
                    <DietTags diet={[d.code.trim().toUpperCase()]} meanings={meanings} />
                  </dt>
                  <dd {...cms(k, `diets.${i}.meaning`)}>{d.meaning}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-[1.25fr_1fr] lg:gap-7">
          <Board k={salads.k} id={partId(salads.k, site, "salads")}>
            <BoardTitle k={salads.k} title={salads.s.title} />
            <Dishes k={salads.k} dishes={salads.s.dishes} meanings={meanings} />
            {salads.s.extras && (
              <p className="mt-5 rounded-xl bg-mint px-4 py-3 text-[0.9375rem] font-semibold text-teal-deep" {...cms(salads.k, "extras")}>
                {salads.s.extras}
              </p>
            )}
          </Board>

          <div className="grid content-start gap-6 lg:gap-7">
            <Board k={soup.k} id={partId(soup.k, site, "soup")} className="bg-mint">
              <BoardTitle k={soup.k} title={soup.s.title} />
              <Dishes k={soup.k} dishes={soup.s.dishes} meanings={meanings} />
            </Board>

            {/* A quote prompt where the soup column runs short. */}
            {s.crowdTitle && (
              <div className="on-light rounded-[1.5rem] border-2 border-dashed border-ink/40 bg-sand p-6 sm:p-8">
                <p className="font-heading text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em] text-ink" {...cms(k, "crowdTitle")}>
                  {s.crowdTitle}
                </p>
                {s.crowdBody && (
                  <p className="mt-2 text-[1.0625rem] leading-[1.65] text-slate" {...cms(k, "crowdBody")}>
                    {s.crowdBody}
                  </p>
                )}
                <Action k={k} field="crowdButton" label={s.crowdButton} href={site.paths.quote} className="mt-6" />
              </div>
            )}
          </div>

          <Board k={sandwiches.k} id={partId(sandwiches.k, site, "sandwiches")} className="lg:col-span-2">
            <BoardTitle
              k={sandwiches.k}
              title={sandwiches.s.title}
              aside={
                sandwiches.s.note ? (
                  <span className="rounded-full bg-gold px-3 py-1 text-[0.75rem] font-bold tracking-[0.12em] text-ink uppercase" {...cms(sandwiches.k, "note")}>
                    {sandwiches.s.note}
                  </span>
                ) : undefined
              }
            />
            <Dishes k={sandwiches.k} dishes={sandwiches.s.dishes} meanings={meanings} columns />
          </Board>
        </div>
      </div>
    </Section>
  )
}
