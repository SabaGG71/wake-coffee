import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { cms, cmsSection } from "@/cms/visual"
import { getPaths, getSection } from "@/cms/content"
import { RichText } from "@/cms/rich"

export async function Hero() {
  const paths = await getPaths()
  const [hero, packages] = await Promise.all([getSection("home.hero"), getSection("home.packages")])

  return (
    <section {...cmsSection("home.hero")} className="shell grid items-center gap-14 pt-10 pb-16 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-16 lg:pb-24">
      <div>
        <p className="eyebrow text-balance" {...cms("home.hero", "eyebrow")}>
          {hero.eyebrow}
        </p>
        <h1 className="display mt-5 text-[clamp(2.6rem,9vw,3.5rem)] text-ink lg:text-[72px]">
          <span {...cms("home.hero", "title")}>{hero.title}</span>{" "}
          <span className="text-teal" {...cms("home.hero", "titleAccent")}>
            {hero.titleAccent}
          </span>
        </h1>
        <RichText
          value={hero.intro}
          edit="home.hero:intro"
          className="mt-6 max-w-[34rem] space-y-4 text-lg leading-[1.7] text-slate sm:text-xl sm:leading-[1.65]"
        />
        <div className="mt-9 flex flex-wrap gap-3">
          <Button asChild size="xl">
            <Link href={paths.quote}>
              <span {...cms("home.hero", "primaryCta")}>{hero.primaryCta}</span>
            </Link>
          </Button>
          <Button asChild size="xl" variant="line">
            {packages.show ? (
              <a href="#packages">
                <span {...cms("home.hero", "secondaryCta")}>{hero.secondaryCta}</span>
              </a>
            ) : (
              <Link href={paths.menu}>See the menu</Link>
            )}
          </Button>
        </div>

        {/* Rows (label left, value right) until xl, then Wavy's divided row, each
            column at its natural width so no value wraps. */}
        {hero.facts.length > 0 && (
          <dl className="mt-12 border-t-2 border-ink xl:flex xl:pt-6">
            {hero.facts.map((fact, i) => (
              <div
                key={`${fact.label}-${i}`}
                className={cn(
                  "flex items-baseline justify-between gap-6 border-b border-ink/10 py-3.5 xl:block xl:border-b-0 xl:py-0",
                  i > 0 && "xl:border-l xl:border-ink/15 xl:pl-7",
                  i < hero.facts.length - 1 && "xl:pr-7",
                )}
              >
                <dt className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase" {...cms("home.hero", `facts.${i}.label`)}>
                  {fact.label}
                </dt>
                <dd className="font-heading text-[1.0625rem] font-bold whitespace-nowrap text-ink xl:mt-1" {...cms("home.hero", `facts.${i}.value`)}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-[34rem] pr-2.5 lg:mr-0">
        <Photo
          name={hero.photo.src}
          edit="home.hero:photo"
          label="Main photo"
          alt={hero.photo.alt}
          sizes="(min-width: 1024px) 34rem, 92vw"
          preload
          tone="tile"
          className="aspect-[4/5] rounded-[1.75rem] border-2 border-ink hard-shadow"
        />
        {/* Sticker in the spirit of Wavy's "The Original" badge. */}
        {(hero.stickerSmall || hero.stickerBig) && (
          <div className="absolute -top-6 -left-3 flex size-28 rotate-[-10deg] flex-col items-center justify-center rounded-full border-2 border-ink bg-gold px-2 text-center text-ink sm:-left-6 sm:size-32">
            <span className="text-[0.625rem] font-bold tracking-[0.18em] uppercase" {...cms("home.hero", "stickerSmall")}>
              {hero.stickerSmall}
            </span>
            <span className="font-heading text-lg leading-none font-extrabold tracking-tight sm:text-xl" {...cms("home.hero", "stickerBig")}>
              {hero.stickerBig}
            </span>
          </div>
        )}
      </div>
    </section>
  )
}
