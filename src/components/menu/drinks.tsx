import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { cms, cmsSection } from "@/cms/visual"
import { getSection } from "@/cms/content"
import { Board, BoardTitle, DraftTag, TwoTone, keepDots } from "@/components/menu/bits"

const splitList = (value: string) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

export async function Signatures() {
  const s = await getSection("menu.signatures")
  const [star, ...rest] = s.drinks

  return (
    <section id="signatures" {...cmsSection("menu.signatures")} className="shell pt-10 pb-10 lg:pt-14 lg:pb-14">
      <p className="eyebrow" {...cms("menu.signatures", "eyebrow")}>
        {s.eyebrow}
      </p>
      <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms("menu.signatures", "title")}>
        {s.title}
      </h2>

      <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-12 lg:gap-7">
        {/* The house signature, big, with the draft tag the Tap Truck shares. */}
        {star && (
          <article className="grid overflow-hidden rounded-[1.75rem] border-2 border-ink bg-mint hard-shadow sm:grid-cols-[1fr_1.15fr] lg:col-span-7">
            <Photo
              name={s.photo.src}
              edit="menu.signatures:photo"
              label={star.name}
              alt={s.photo.alt}
              sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 92vw"
              preload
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
              <h3 className="mt-6 font-heading text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance text-ink" {...cms("menu.signatures", "drinks.0.name")}>
                <TwoTone name={star.name} accent={star.accent} />
              </h3>
              <p className="mt-4 text-[1.0625rem] leading-[1.7] text-slate" {...cms("menu.signatures", "drinks.0.line")}>
                {star.line}
              </p>
            </div>
          </article>
        )}

        <div className="grid gap-6 lg:col-span-5 lg:gap-7">
          {rest.map((drink, i) => {
            const flavors = splitList(drink.flavors)
            return (
              <article
                key={`${drink.name}-${i}`}
                className="rounded-[1.5rem] border-2 border-ink bg-white p-6 shadow-[6px_6px_0_0_var(--color-ink)]"
              >
                {drink.draft && <DraftTag label={s.draftLabel} className="mb-3" />}
                <h3 className="font-heading text-[1.4375rem] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink" {...cms("menu.signatures", `drinks.${i + 1}.name`)}>
                  <TwoTone name={drink.name} accent={drink.accent} />
                </h3>
                <p className="mt-2 text-[0.9375rem] leading-[1.65] text-slate" {...cms("menu.signatures", `drinks.${i + 1}.line`)}>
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
    </section>
  )
}

export async function ClassicsAndTea() {
  const [classics, tea] = await Promise.all([getSection("menu.classics"), getSection("menu.tea")])

  return (
    <section className="shell grid gap-6 pb-16 lg:grid-cols-[1.15fr_1fr] lg:gap-7 lg:pb-24">
      <Board id="classics" section="menu.classics">
        <BoardTitle edit="menu.classics:title">{classics.title}</BoardTitle>
        {/* columns, not grid: the list reads down the first column like the print. */}
        <ul className="mt-2 columns-2 gap-x-6 sm:gap-x-8">
          {classics.drinks.map((drink, i) => (
            <li
              key={`${drink.name}-${i}`}
              className="break-inside-avoid border-b border-ink/10 py-3.5 font-heading text-[0.9375rem] font-semibold whitespace-nowrap text-ink sm:text-[1.0625rem]"
            >
              <span {...cms("menu.classics", `drinks.${i}.name`)}>{drink.name}</span>
              {drink.note && (
                <span className="ml-1.5 text-sm font-medium text-slate/80" {...cms("menu.classics", `drinks.${i}.note`)}>
                  {drink.note}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Board>

      <Board id="tea" section="menu.tea" className="bg-sand">
        <BoardTitle edit="menu.tea:title">{tea.title}</BoardTitle>
        <ul className="mt-2">
          {tea.drinks.map((drink, i) => (
            <li key={`${drink.name}-${i}`} className="border-b border-ink/10 py-3.5 last:border-b-0">
              <p className="font-heading text-[1.0625rem] font-bold text-ink" {...cms("menu.tea", `drinks.${i}.name`)}>
                {drink.name}
              </p>
              {drink.line && (
                <p className="mt-0.5 text-[0.9375rem] text-slate" {...cms("menu.tea", `drinks.${i}.line`)}>
                  {keepDots(drink.line)}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Board>
    </section>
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

export async function Riptides() {
  const s = await getSection("menu.riptides")

  return (
    <section id="riptides" {...cmsSection("menu.riptides")} className="border-y-2 border-ink bg-tile py-16 lg:py-24">
      <div className="shell grid items-center gap-10 lg:grid-cols-[1fr_1.75fr] lg:gap-16">
        <div>
          <p className="eyebrow" {...cms("menu.riptides", "eyebrow")}>
            {s.eyebrow}
          </p>
          <h2 className="display mt-3 text-[clamp(3.5rem,10vw,6.5rem)] text-ink" {...cms("menu.riptides", "title")}>
            {s.title}
          </h2>
          {s.countLine && (
            <p className="mt-4 max-w-sm text-[1.0625rem] leading-[1.7] text-slate">
              {s.countLine.replace("{count}", String(s.flavors.length))}
            </p>
          )}
        </div>

        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
          {s.flavors.map((flavor, i) => (
            <li
              key={`${flavor.name}-${i}`}
              className="flex flex-col gap-4 rounded-2xl border-2 border-ink bg-white p-4 shadow-[4px_4px_0_0_var(--color-ink)] sm:p-5"
            >
              <Swatch colors={flavor.colors} />
              <div>
                <p className="font-heading text-[1.0625rem] leading-tight font-bold text-ink" {...cms("menu.riptides", `flavors.${i}.name`)}>
                  {flavor.name}
                </p>
                <p className="mt-1 text-sm leading-snug text-slate" {...cms("menu.riptides", `flavors.${i}.line`)}>
                  {flavor.line}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export async function Seasonal() {
  const s = await getSection("menu.seasonal")
  if (!s.drinks.length) return null

  return (
    <section id="seasonal" {...cmsSection("menu.seasonal")} className="shell py-16 lg:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
        <Photo
          name={s.photo.src}
          edit="menu.seasonal:photo"
          label={s.eyebrow}
          alt={s.photo.alt}
          sizes="(min-width: 1024px) 30rem, 92vw"
          tone="sand"
          className="mx-auto aspect-[4/3] w-full max-w-[30rem] rounded-[1.75rem] border-2 border-ink hard-shadow sm:aspect-[4/5] lg:mx-0"
        />

        <div>
          <p className="eyebrow" {...cms("menu.seasonal", "eyebrow")}>
            {s.eyebrow}
          </p>
          <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.5rem)]" {...cms("menu.seasonal", "title")}>
            {s.title}
          </h2>
          <ol className="mt-10 border-t-2 border-ink">
            {s.drinks.map((drink, i) => (
              <li
                key={`${drink.name}-${i}`}
                className={cn("grid gap-1 py-6 sm:grid-cols-[3rem_1fr]", i > 0 && "border-t border-ink/15")}
              >
                <span aria-hidden className="font-heading text-sm font-bold text-teal-deep">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-heading text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em] text-ink" {...cms("menu.seasonal", `drinks.${i}.name`)}>
                    <TwoTone name={drink.name} accent={drink.accent} />
                  </h3>
                  <p className="mt-2 max-w-xl text-[1.0625rem] leading-[1.7] text-slate" {...cms("menu.seasonal", `drinks.${i}.line`)}>
                    {drink.line}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
