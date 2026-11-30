import Link from "next/link"
import { CheckIcon, PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { cms, cmsList, cmsSection } from "@/cms/visual"
import { getPaths, getSection } from "@/cms/content"
import { RichText, isEmptyRich } from "@/cms/rich"
import type { SectionData } from "@/cms/sections"

type Section = SectionData<"home.packages">
type Package = Section["packages"][number]

const K = "home.packages"

// What each package pours, so Tap and Espresso never blur together.
const segments: Record<string, ("espresso" | "draft")[]> = {
  espresso: ["espresso"],
  draft: ["draft"],
  both: ["espresso", "draft"],
}

function PourTag({ pour }: { pour: string }) {
  return (
    <p className="inline-flex self-start overflow-hidden rounded-full border-2 border-ink text-[0.6875rem] font-bold tracking-[0.14em] uppercase">
      {(segments[pour] ?? segments.draft).map((s, i) => (
        <span
          key={s}
          className={cn(
            "px-3 py-1",
            s === "espresso" ? "bg-teal text-white" : "bg-gold text-ink",
            i > 0 && "border-l-2 border-ink",
          )}
        >
          {s === "espresso" ? "Espresso" : "Draft"}
        </span>
      ))}
    </p>
  )
}

// "Starting at $___": the space Adam asked for, filled in the editor. The
// price carries the editor's mark on its own, so "Edit on the page" types into
// the number and leaves the label and the $ alone. Empty, it shows the dashed
// blank (CSS :empty), still there to click and fill in.
function StartingAt({ value, label, showEmpty, index }: { value: string; label: string; showEmpty: boolean; index: number }) {
  if (!value && !showEmpty) return null
  return (
    <p className="mt-5 flex items-baseline gap-2.5 border-t border-ink/10 pt-4">
      <span className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase" {...cms(K, "startingAtLabel")}>
        {label}
      </span>
      <span className={cn("font-heading text-[1.375rem] font-extrabold", value ? "text-ink" : "text-ink/35")}>
        $
        <span
          className="ml-0.5 inline-block min-w-16 empty:h-[0.9em] empty:border-b-2 empty:border-dashed empty:border-ink/25"
          {...cms(K, `packages.${index}.startingAt`)}
        >
          {value.replace(/^\$/, "")}
        </span>
        {!value && <span className="sr-only">price to come</span>}
      </span>
    </p>
  )
}

function PackagePhotos({ pkg, wide, index }: { pkg: Package; wide: boolean; index: number }) {
  const photos = pkg.photos.map((p, n) => ({ ...p, n })).filter((p) => p.image.src).slice(0, 2)
  if (!photos.length) return null
  const ratio = wide ? "aspect-[4/3] lg:aspect-[16/9]" : "aspect-[4/3]"
  // One photo fills the frame; two sit side by side (the two-station packages).
  // The page editor can add a second photo or remove one (cmsList).
  return (
    <div
      {...cmsList(`${K}:packages.${index}.photos`, "overlay")}
      className={cn(ratio, "relative grid border-b-2 border-ink", photos.length === 2 && "grid-cols-2")}
    >
      {photos.map((p, i) => (
        <Photo
          key={`${p.image.src}-${i}`}
          name={p.image.src}
          edit={`${K}:packages.${index}.photos.${p.n}.image`}
          label={pkg.name}
          alt={p.image.alt}
          sizes={
            photos.length === 2
              ? "(min-width: 1024px) 20rem, (min-width: 768px) 23vw, 46vw"
              : wide
                ? "(min-width: 1024px) 40rem, (min-width: 768px) 45vw, 92vw"
                : "(min-width: 1024px) 26rem, (min-width: 768px) 45vw, 92vw"
          }
          tone="tile"
          className={cn("h-full", i > 0 && "border-l-2 border-ink")}
        />
      ))}
    </div>
  )
}

// A comparison cell: "yes" = ✓, "" = blank, "dots:1".."dots:3", or text as written.
function Cell({ value }: { value: string }) {
  if (value === "yes")
    return (
      <>
        <CheckIcon className="mx-auto size-5 stroke-[3] text-teal-deep" aria-hidden />
        <span className="sr-only">Yes</span>
      </>
    )
  if (!value) return <span className="sr-only">No</span>
  const dots = /^dots:([1-3])$/.exec(value)
  if (dots) {
    const n = Number(dots[1])
    return (
      <span role="img" aria-label={`${n} of 3`} className="inline-flex gap-1">
        {[1, 2, 3].map((d) => (
          <span
            key={d}
            className={cn("size-2.5 rounded-full border-2 border-teal-deep", d <= n ? "bg-teal-deep" : "bg-transparent")}
          />
        ))}
      </span>
    )
  }
  return <span className="text-sm font-medium whitespace-nowrap text-slate">{value}</span>
}

export async function Packages() {
  const paths = await getPaths()
  const s = await getSection("home.packages")
  if (!s.show) return null
  const packages = s.packages
  const { columns, rows } = s.compare

  return (
    <section id="packages" {...cmsSection(K)} className="shell py-20 lg:py-28">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow" {...cms(K, "eyebrow")}>
            {s.eyebrow}
          </p>
          <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms(K, "title")}>
            {s.title}
          </h2>
        </div>
        {s.helpLink && (
          <Link href={paths.quote} className="shrink-0 text-[1.0625rem] font-semibold text-teal-deep link-underline">
            <span {...cms(K, "helpLink")}>{s.helpLink}</span>
          </Link>
        )}
      </div>

      {s.swipeHint && packages.length > 1 && (
        <p className="mt-6 text-sm font-semibold text-teal-deep md:hidden">
          {s.swipeHint.replace("{count}", String(packages.length))}
        </p>
      )}

      {/* Phones: one swipe row, the next card peeking in, so five packages take
          one card's height. md+: three across, then two wider ones, so no row is
          left half empty. Cards in a row share one height, and the price, details
          and button sit on the same line at the bottom of each.
          relative: screen-reader-only text inside can't widen the page. */}
      <ul className="relative -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pt-1 pb-5 [scrollbar-width:none] after:w-1 after:shrink-0 after:content-[''] md:mx-0 md:mt-12 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pt-0 md:pb-0 md:after:hidden lg:mt-14 lg:grid-cols-6 lg:gap-7 [&::-webkit-scrollbar]:hidden">
        {packages.map((pkg, i) => {
          // Rows of three, then the remainder in wider cards.
          const wide = packages.length > 3 && i >= Math.floor(packages.length / 3) * 3 && packages.length % 3 !== 0
          return (
            <li
              key={`${pkg.name}-${i}`}
              className={cn(
                "relative flex w-[84%] shrink-0 snap-start flex-col overflow-hidden rounded-[1.5rem] border-2 border-ink bg-white shadow-[6px_6px_0_0_var(--color-ink)] md:w-auto",
                wide ? (packages.length % 3 === 1 ? "lg:col-span-6" : "lg:col-span-3") : "lg:col-span-2",
                i === packages.length - 1 && packages.length % 2 === 1 && "md:col-span-2",
              )}
            >
              <PackagePhotos pkg={pkg} wide={wide} index={i} />

              <div className="flex flex-1 flex-col p-6 sm:p-7">
                <PourTag pour={pkg.pour} />
                <h3 className="mt-4 font-heading text-[1.625rem] leading-[1.15] font-extrabold tracking-[-0.025em] text-ink" {...cms(K, `packages.${i}.name`)}>
                  {pkg.name}
                </h3>
                {pkg.tagline && (
                  <p className="mt-1.5 font-heading text-[1.0625rem] leading-snug font-semibold text-teal-deep" {...cms(K, `packages.${i}.tagline`)}>
                    {pkg.tagline}
                  </p>
                )}
                <RichText value={pkg.short} edit={`${K}:packages.${i}.short`} className="mt-3 space-y-3 text-[1rem] leading-[1.7] text-slate" />

                {/* Pinned to the bottom, so every card in a row lines up. */}
                <div className="mt-auto">
                  <StartingAt value={pkg.startingAt} label={s.startingAtLabel} showEmpty={s.showEmptyPrices} index={i} />

                  {/* Native <details>: folded for people, still in the HTML for Google. */}
                  {(!isEmptyRich(pkg.full) || pkg.glance.length > 0) && (
                    <details className="group mt-4 border-t border-ink/10">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[0.9375rem] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                        <span>
                          {s.detailsLabel}
                          <span className="sr-only"> for {pkg.name}</span>
                        </span>
                        <PlusIcon
                          className="size-5 shrink-0 text-teal-deep transition-transform duration-200 group-open:rotate-45"
                          aria-hidden
                        />
                      </summary>
                      <div className="pb-5">
                        <RichText value={pkg.full} edit={`${K}:packages.${i}.full`} className="space-y-3 text-[0.9375rem] leading-[1.7] text-slate" />
                        {pkg.glance.length > 0 && (
                          <>
                            <p className="mt-6 text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase">
                              {s.glanceLabel}
                            </p>
                            <dl className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
                              {pkg.glance.map((row, j) => (
                                <div key={`${row.label}-${j}`} className="grid gap-0.5 py-2.5 sm:grid-cols-[7.5rem_1fr] sm:gap-4">
                                  <dt className="text-[0.875rem] font-semibold text-ink" {...cms(K, `packages.${i}.glance.${j}.label`)}>
                                    {row.label}
                                  </dt>
                                  <dd className="text-[0.9375rem] leading-snug text-slate" {...cms(K, `packages.${i}.glance.${j}.value`)}>
                                    {row.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </>
                        )}
                      </div>
                    </details>
                  )}

                  {/* Adam's own button line for each package. */}
                  <Button
                    asChild
                    size="xl"
                    className="mt-2 h-auto min-h-12 w-full py-3 text-center leading-snug whitespace-normal"
                  >
                    <Link href={paths.quote}>
                      <span {...cms(K, `packages.${i}.cta`)}>{pkg.cta}</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* The comparison table from the end of Adam's packages document. */}
      {columns.length > 0 && rows.length > 0 && (
        <div className="mt-16 lg:mt-20">
          <h3 className="display text-[clamp(1.875rem,3.2vw,2.5rem)]" {...cms(K, "compareTitle")}>
            {s.compareTitle}
          </h3>
          {s.compareHint && <p className="mt-2 text-sm text-slate md:hidden">{s.compareHint}</p>}
          {/* relative: the hidden "Yes"/"No" labels are absolutely positioned and
              would otherwise stretch the page sideways on phones. */}
          <div {...cms(K, "compare")} className="relative mt-6 overflow-x-auto rounded-[1.5rem] border-2 border-ink bg-white shadow-[6px_6px_0_0_var(--color-ink)]">
            <table className="w-full min-w-[40rem] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-ink bg-mint">
                  <th scope="col" className="sticky left-0 z-10 bg-mint p-4">
                    <span className="sr-only">Feature</span>
                  </th>
                  {columns.map((col, i) => (
                    <th
                      key={`${col}-${i}`}
                      scope="col"
                      className="p-4 text-center font-heading text-[0.9375rem] leading-tight font-bold text-ink"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, r) => (
                  <tr key={`${row.label}-${r}`} className="border-b border-ink/10 last:border-b-0">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-white p-4 text-[0.9375rem] font-semibold whitespace-nowrap text-ink"
                    >
                      {row.label}
                    </th>
                    {columns.map((col, c) => (
                      <td key={`${col}-${c}`} className="p-4 text-center">
                        <Cell value={row.cells[c] ?? ""} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
