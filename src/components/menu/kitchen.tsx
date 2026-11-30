import Link from "next/link"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { findBrand } from "@/lib/assets"
import { cms, cmsSection } from "@/cms/visual"
import { getPaths, getSection } from "@/cms/content"
import { Board, BoardTitle, DietTags, dietCodes, keepDots } from "@/components/menu/bits"

type Dish = { name: string; diet: string; line: string }

// The line from the bottom of the printed lunch menu, with the mascot walking
// across it the way he does on the print.
export async function Mission() {
  const s = await getSection("menu.mission")
  const mascot = findBrand("mascot")

  return (
    <section {...cmsSection("menu.mission")} className="border-y-2 border-ink bg-gold">
      <div className="shell grid items-center gap-8 py-14 sm:grid-cols-[auto_1fr] sm:gap-12 lg:py-16">
        {mascot && <Image src={mascot} alt="" width={801} height={900} className="h-36 w-auto sm:h-44 lg:h-52" />}
        <div>
          <h2 className="display text-[clamp(2.5rem,6vw,4.5rem)] text-ink" {...cms("menu.mission", "title")}>
            {s.title}
          </h2>
          {s.body && (
            <p className="mt-4 max-w-3xl text-[1.0625rem] leading-[1.7] text-ink/80 sm:text-lg" {...cms("menu.mission", "body")}>
              {s.body}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function Dishes({
  dishes,
  meanings,
  columns,
  section,
}: {
  dishes: Dish[]
  meanings: Record<string, string>
  columns?: boolean
  section: string
}) {
  return (
    <ul className={columns ? "sm:grid sm:grid-cols-2 sm:gap-x-10" : undefined}>
      {dishes.map((dish, i) => (
        <li
          key={`${dish.name}-${i}`}
          className={cn(
            "border-b border-ink/10 py-3.5 last:border-b-0 sm:py-4",
            // In two columns the last row has two items: drop the rule under both.
            columns && dishes.length % 2 === 0 && i === dishes.length - 2 && "sm:border-b-0",
          )}
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h4 className="font-heading text-[1.125rem] leading-snug font-bold text-ink" {...cms(section, `dishes.${i}.name`)}>
              {dish.name}
            </h4>
            <DietTags diet={dietCodes(dish.diet)} meanings={meanings} />
          </div>
          {dish.line && (
            <p className="mt-1 text-[0.9375rem] leading-[1.6] text-slate sm:leading-[1.65]" {...cms(section, `dishes.${i}.line`)}>
              {keepDots(dish.line)}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

export async function Kitchen() {
  const paths = await getPaths()
  const [k, salads, soup, sandwiches] = await Promise.all([
    getSection("menu.kitchen"),
    getSection("menu.salads"),
    getSection("menu.soup"),
    getSection("menu.sandwiches"),
  ])
  const meanings = Object.fromEntries(k.diets.map((d) => [d.code.trim().toUpperCase(), d.meaning]))

  return (
    <section {...cmsSection("menu.kitchen")} className="shell py-16 lg:py-24">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow" {...cms("menu.kitchen", "eyebrow")}>
            {k.eyebrow}
          </p>
          <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms("menu.kitchen", "title")}>
            {k.title}
          </h2>
        </div>
        {/* Legend for the tags on each dish. */}
        {k.diets.length > 0 && (
          <dl className="flex flex-wrap gap-x-5 gap-y-2 lg:max-w-md lg:justify-end">
            {k.diets.map((d, i) => (
              <div key={`${d.code}-${i}`} className="flex items-center gap-1.5 text-sm text-slate">
                <dt>
                  <DietTags diet={[d.code.trim().toUpperCase()]} meanings={meanings} />
                </dt>
                <dd {...cms("menu.kitchen", `diets.${i}.meaning`)}>{d.meaning}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-[1.25fr_1fr] lg:gap-7">
        <Board id="salads" section="menu.salads">
          <BoardTitle edit="menu.salads:title">{salads.title}</BoardTitle>
          <Dishes dishes={salads.dishes} meanings={meanings} section="menu.salads" />
          {salads.extras && (
            <p className="mt-5 rounded-xl bg-mint px-4 py-3 text-[0.9375rem] font-semibold text-teal-deep" {...cms("menu.salads", "extras")}>
              {salads.extras}
            </p>
          )}
        </Board>

        <div className="grid content-start gap-6 lg:gap-7">
          <Board id="soup" section="menu.soup" className="bg-mint">
            <BoardTitle edit="menu.soup:title">{soup.title}</BoardTitle>
            <Dishes dishes={soup.dishes} meanings={meanings} section="menu.soup" />
          </Board>

          {/* A quote prompt where the soup column runs short. */}
          {k.crowdTitle && (
            <div className="rounded-[1.5rem] border-2 border-dashed border-ink/40 bg-sand p-6 sm:p-8">
              <p className="font-heading text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em] text-ink" {...cms("menu.kitchen", "crowdTitle")}>
                {k.crowdTitle}
              </p>
              {k.crowdBody && (
                <p className="mt-2 text-[1.0625rem] leading-[1.65] text-slate" {...cms("menu.kitchen", "crowdBody")}>
                  {k.crowdBody}
                </p>
              )}
              <Button asChild size="xl" className="mt-6">
                <Link href={paths.quote}>
                  <span {...cms("menu.kitchen", "crowdButton")}>{k.crowdButton}</span>
                </Link>
              </Button>
            </div>
          )}
        </div>

        <Board id="sandwiches" section="menu.sandwiches" className="lg:col-span-2">
          <BoardTitle
            edit="menu.sandwiches:title"
            aside={
              sandwiches.note ? (
                <span className="rounded-full bg-gold px-3 py-1 text-[0.75rem] font-bold tracking-[0.12em] text-ink uppercase" {...cms("menu.sandwiches", "note")}>
                  {sandwiches.note}
                </span>
              ) : undefined
            }
          >
            {sandwiches.title}
          </BoardTitle>
          <Dishes dishes={sandwiches.dishes} meanings={meanings} columns section="menu.sandwiches" />
        </Board>
      </div>
    </section>
  )
}
