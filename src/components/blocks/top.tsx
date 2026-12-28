import Image from "next/image"
import { Action, BIG_CARD, PHOTO_FRAMES, PHOTO_SHAPES, SMALL_FRAMES, Section, hasPlace, roomOf, type SectionProps } from "@/components/section"
import { CartWindow } from "@/components/blocks/awning"
import { Wave } from "@/components/blocks/wave"
import { Photo } from "@/components/photo"
import { QuoteForm } from "@/components/quote-form"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import type { HeaderData } from "@/cms/blocks"
import { FORM_LINK, hrefOf } from "@/cms/links"
import { RichText } from "@/cms/rich"
import type { SectionData } from "@/cms/sections"
import { backgroundHex, boxSurface } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

// The first section of the home page and of every page made in the editor: the
// page's one main heading, a few lines, and one of eight designs around them.
// Its main button never leaves a made page: it scrolls to the quote form.

type Button = { field: string; label: string; href: string | null; look?: string }
type TopData = Omit<HeaderData, "button" | "second" | "secondLink">
type Props = SectionProps<TopData> & { buttons: Button[]; home?: boolean }

const H1 = {
  home: "text-[length:calc(clamp(2.6rem,9vw,3.5rem)*var(--heading,1))] lg:text-[length:calc(72px*var(--heading,1))]",
  page: "text-[length:calc(clamp(2.5rem,8.5vw,3.5rem)*var(--heading,1))] lg:text-[length:calc(64px*var(--heading,1))]",
  box: "text-[length:calc(clamp(2.4rem,8vw,3.25rem)*var(--heading,1))] lg:text-[length:calc(60px*var(--heading,1))]",
  huge: "text-[length:calc(clamp(2.75rem,8.4vw,6.25rem)*var(--heading,1))]",
}

function Title({ k, s, size }: { k: string; s: TopData; size: string }) {
  return (
    <>
      {s.eyebrow && (
        <p className="eyebrow mb-5 text-balance" {...cms(k, "eyebrow")}>
          {s.eyebrow}
        </p>
      )}
      <h1 className={cn("display text-ink", size)}>
        <span {...cms(k, "title")}>{s.title}</span>
        {s.titleAccent && (
          <>
            {" "}
            <span className="text-teal" {...cms(k, "titleAccent")}>
              {s.titleAccent}
            </span>
          </>
        )}
      </h1>
    </>
  )
}

function Intro({ k, s, className }: { k: string; s: TopData; className?: string }) {
  return (
    <RichText
      value={s.intro}
      edit={mark(k, "intro")}
      className={cn("max-w-[34rem] space-y-4 text-lg leading-[1.7] text-slate sm:text-xl sm:leading-[1.65]", className)}
    />
  )
}

function Buttons({ k, buttons, className }: { k: string; buttons: Button[]; className?: string }) {
  if (!buttons.some((b) => b.label && b.href)) return null
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {buttons.map((b) => (
        <Action key={b.field} k={k} {...b} />
      ))}
    </div>
  )
}

// Rows (label left, value right) until xl, then Wavy's divided row, each column
// at its natural width so no value wraps.
function Facts({ k, facts, className }: { k: string; facts: TopData["facts"]; className?: string }) {
  if (!facts.length) return null
  return (
    <dl className={cn("border-t-2 border-ink xl:flex xl:pt-6", className)}>
      {facts.map((fact, i) => (
        <div
          key={i}
          className={cn(
            "flex items-baseline justify-between gap-6 border-b border-ink/10 py-3.5 xl:block xl:border-b-0 xl:py-0",
            i > 0 && "xl:border-l xl:border-ink/15 xl:pl-7",
            i < facts.length - 1 && "xl:pr-7",
          )}
        >
          <dt className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase" {...cms(k, `facts.${i}.label`)}>
            {fact.label}
          </dt>
          <dd className="font-heading text-[1.0625rem] font-bold whitespace-nowrap text-ink xl:mt-1" {...cms(k, `facts.${i}.value`)}>
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

// In the spirit of Wavy's "The Original" badge.
function Sticker({ k, s, className }: { k: string; s: TopData; className?: string }) {
  if (!s.stickerSmall && !s.stickerBig) return null
  return (
    <div
      className={cn(
        "on-light absolute z-10 flex size-28 rotate-[-10deg] flex-col items-center justify-center rounded-full border-2 border-ink bg-gold px-2 text-center text-ink sm:size-32",
        className,
      )}
    >
      <span className="text-[0.625rem] font-bold tracking-[0.18em] uppercase" {...cms(k, "stickerSmall")}>
        {s.stickerSmall}
      </span>
      <span className="font-heading text-lg leading-none font-extrabold tracking-tight sm:text-xl" {...cms(k, "stickerBig")}>
        {s.stickerBig}
      </span>
    </div>
  )
}

const CORNER = "-top-6 -left-3 sm:-left-6"

// Words on one side, one photo or three on the other.
function Split({ k, s, site, buttons, home }: Props) {
  const three = s.design === "photos"
  const cart = s.design === "window"
  const left = s.photoSide === "left"
  const upright = !cart && s.photoShape !== "wide"
  const photos = [
    { field: "photo", image: s.photo, label: "Main photo" },
    { field: "photo2", image: s.photo2, label: "Second photo" },
    { field: "photo3", image: s.photo3, label: "Third photo" },
  ].filter(({ image }) => hasPlace(image, site))
  const photo = three ? photos.length > 0 : cart ? hasPlace(s.photo, site) : Boolean(s.photo.src)
  const frame = three ? cn("rounded-[1.5rem]", SMALL_FRAMES[s.photoFrame]) : ""
  return (
    <div
      className={cn(
        "shell grid items-center lg:gap-16",
        home ? "gap-14" : "gap-12",
        photo && (left ? "lg:grid-cols-[1fr_1.05fr]" : home && !three && !cart ? "lg:grid-cols-[1.1fr_1fr]" : "lg:grid-cols-[1.05fr_1fr]"),
      )}
    >
      <div className={cn(!photo && "max-w-4xl")}>
        <Title k={k} s={s} size={home ? H1.home : H1.page} />
        <Intro k={k} s={s} className="mt-6" />
        <Buttons k={k} buttons={buttons} className="mt-9" />
        <Facts k={k} facts={s.facts} className="mt-12" />
      </div>

      {photo && (
        <div className={cn("relative mx-auto w-full pr-2.5", !three && upright ? "max-w-[34rem]" : "pb-2.5", left ? "lg:order-first lg:ml-0" : "lg:mr-0")}>
          {three ? (
            <div className="grid aspect-square grid-cols-2 grid-rows-2 gap-3 sm:gap-4 lg:gap-5">
              {photos.map(({ field, image, label }, i) => (
                <Photo
                  key={field}
                  image={image}
                  edit={mark(k, field)}
                  label={label}
                  sizes="(min-width: 1024px) 20rem, 46vw"
                  preload={i === 0}
                  still={site.still}
                  tone="tile"
                  className={cn(frame, (i === 0 || photos.length === 2) && "row-span-2", photos.length === 1 && "col-span-2")}
                />
              ))}
            </div>
          ) : cart ? (
            <CartWindow>
              <Photo
                image={s.photo}
                edit={mark(k, "photo")}
                label="Main photo"
                sizes="(min-width: 1024px) 36rem, 88vw"
                preload
                still={site.still}
                tone="tile"
                className="aspect-[6/5] border-x-2 border-(--wake-ink)"
              />
            </CartWindow>
          ) : (
            <Photo
              image={s.photo}
              edit={mark(k, "photo")}
              label="Main photo"
              sizes={upright ? "(min-width: 1024px) 34rem, 92vw" : "(min-width: 1024px) 38rem, 92vw"}
              preload
              still={site.still}
              tone="tile"
              className={cn("w-full", PHOTO_SHAPES[s.photoShape] ?? PHOTO_SHAPES.tall, PHOTO_FRAMES[s.photoFrame])}
            />
          )}
          <Sticker k={k} s={s} className={cart ? "-bottom-5 -left-3 sm:-left-6" : CORNER} />
        </div>
      )}
    </div>
  )
}

// One big box: words on its color, the photo filling the other half.
function Boxed({ k, s, site, buttons }: Props) {
  const left = s.photoSide === "left"
  return (
    <div className="shell">
      <div className="relative">
        <div className={cn(BIG_CARD, "grid", s.photo.src && "lg:grid-cols-2")} style={boxSurface(s.boxColor)}>
          <div className="flex flex-col justify-center p-7 sm:p-12 lg:px-14 lg:py-16">
            <Title k={k} s={s} size={H1.box} />
            <Intro k={k} s={s} className="mt-6" />
            <Buttons k={k} buttons={buttons} className="mt-9" />
            <Facts k={k} facts={s.facts} className="mt-10" />
          </div>
          {s.photo.src && (
            <Photo
              image={s.photo}
              edit={mark(k, "photo")}
              label="Main photo"
              sizes="(min-width: 1024px) 42rem, 92vw"
              preload
              still={site.still}
              tone="tile"
              className={cn("aspect-[5/4] border-t-2 border-(--frame) lg:aspect-auto lg:min-h-[36rem] lg:border-t-0", left ? "lg:order-first lg:border-r-2" : "lg:border-l-2")}
            />
          )}
        </div>
        <Sticker k={k} s={s} className="-top-8 right-6 sm:right-10" />
      </div>
    </div>
  )
}

// The heading across the page, the lines beside or under it, one wide photo.
function Wide({ k, s, site, buttons }: Props) {
  const center = s.align === "center"
  return (
    <div className="shell">
      <div className={cn(center ? "mx-auto max-w-4xl text-center" : "grid gap-x-16 gap-y-6 lg:grid-cols-[1.35fr_1fr] lg:items-end")}>
        <div>
          <Title k={k} s={s} size={H1.page} />
        </div>
        <div>
          <Intro k={k} s={s} className={cn(center && "mx-auto mt-6")} />
          <Buttons k={k} buttons={buttons} className={cn("mt-7", center && "justify-center")} />
        </div>
      </div>
      {hasPlace(s.photo, site) && (
        <div className="relative mt-10 pr-2.5 lg:mt-14">
          <Photo
            image={s.photo}
            edit={mark(k, "photo")}
            label="Main photo"
            sizes="(min-width: 1344px) 80rem, 94vw"
            preload
            still={site.still}
            tone="tile"
            className={cn("aspect-[4/3] w-full rounded-[1.75rem] sm:aspect-[2/1] lg:aspect-[21/9]", PHOTO_FRAMES[s.photoFrame])}
          />
          <Sticker k={k} s={s} className={CORNER} />
        </div>
      )}
      <Facts k={k} facts={s.facts} className="mt-12" />
    </div>
  )
}

// The photo from edge to edge under the words, the wave of the logo cut into
// its upper edge.
function UnderWave({ k, s, site, buttons }: Props) {
  const center = s.align === "center"
  return (
    <>
      <div {...roomOf(s)} className="pt-10 pb-8 sm:pt-14 lg:pt-16 lg:pb-10">
        <div className={cn("shell", center ? "text-center" : "grid gap-x-16 gap-y-6 lg:grid-cols-[1.35fr_1fr] lg:items-end")}>
          <div className={cn(center && "mx-auto max-w-4xl")}>
            <Title k={k} s={s} size={H1.page} />
          </div>
          <div>
            <Intro k={k} s={s} className={cn(center && "mx-auto mt-6")} />
            <Buttons k={k} buttons={buttons} className={cn("mt-7", center && "justify-center")} />
          </div>
          <Facts k={k} facts={s.facts} className="mt-4 text-left lg:col-span-2" />
        </div>
      </div>
      {hasPlace(s.photo, site) && (
        <div className="relative">
          <Photo
            image={s.photo}
            edit={mark(k, "photo")}
            label="Main photo"
            sizes="100vw"
            preload
            still={site.still}
            tone="tile"
            className="h-[clamp(19rem,42vw,36rem)] w-full border-b-2 border-(--wake-ink)"
          />
          <Wave over color={backgroundHex(s.background) ?? "#fbf9f5"} className="pointer-events-none absolute inset-x-0 top-0 h-[clamp(3rem,7.5vw,7rem)]" />
          <Sticker k={k} s={s} className="top-2 right-[6%] sm:-top-2" />
        </div>
      )}
    </>
  )
}

// Type only, as big as it goes.
function Words({ k, s, buttons }: Props) {
  const center = s.align === "center"
  return (
    <div className="shell">
      <div className={cn("max-w-6xl", center && "mx-auto text-center")}>
        <Title k={k} s={s} size={H1.huge} />
        <div className={cn("mt-8 lg:mt-10", !center && "grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_auto] lg:items-end")}>
          <Intro k={k} s={s} className={cn(center && "mx-auto")} />
          <Buttons k={k} buttons={buttons} className={cn(center && "mt-9 justify-center")} />
        </div>
        <Facts k={k} facts={s.facts} className="mt-12" />
      </div>
    </div>
  )
}

// The quote form right beside the heading, instead of at the end of the page.
// On phones it follows the words, and the photo comes after it.
function WithForm({ k, s, site, buttons }: Props) {
  const mascot = findBrand("mascot")
  const left = s.photoSide === "left"
  return (
    <div className={cn("shell grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-10 lg:grid-rows-[auto_1fr]", left ? "lg:grid-cols-[28rem_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_28rem]")}>
      <div className={cn(left && "lg:col-start-2", !s.photo.src && "lg:row-span-2 lg:self-center")}>
        <Title k={k} s={s} size={H1.page} />
        <Intro k={k} s={s} className="mt-6" />
        <Buttons k={k} buttons={buttons.slice(1)} className="mt-7" />
        <Facts k={k} facts={s.facts} className="mt-10" />
      </div>
      <div
        id={site.still ? undefined : "quote"}
        className={cn("relative mx-auto w-full max-w-[28rem] min-w-0 pt-[5.25rem] pr-2.5 lg:mx-0 lg:row-span-2 lg:row-start-1 lg:self-start", left ? "lg:col-start-1" : "lg:col-start-2")}
      >
        {mascot && <Image src={mascot} alt="" width={801} height={900} preload={!site.still} className="absolute top-0 right-9 z-10 h-[5.75rem] w-auto" />}
        <div className={cn(BIG_CARD, "bg-white p-3 sm:p-5")}>
          <QuoteForm site={site} />
        </div>
      </div>
      {s.photo.src && (
        <Photo
          image={s.photo}
          edit={mark(k, "photo")}
          label="Main photo"
          sizes="(min-width: 1024px) 46rem, 92vw"
          still={site.still}
          tone="tile"
          className={cn("aspect-[16/9] w-full self-start rounded-[1.75rem] border-2 border-ink", left && "lg:col-start-2")}
        />
      )}
    </div>
  )
}

const DESIGNS: Record<string, (props: Props) => React.ReactNode> = { split: Split, photos: Split, window: Split, card: Boxed, wide: Wide, wave: UnderWave, words: Words, form: WithForm }

function Top(props: Props) {
  const Design = DESIGNS[props.s.design] ?? Split
  const bleed = Design === UnderWave
  return (
    <Section k={props.k} s={props.s} site={props.site} bleed={bleed} className={bleed ? "overflow-clip" : "pt-10 pb-16 sm:pt-14 lg:pt-16 lg:pb-24"}>
      <Design {...props} />
    </Section>
  )
}

export const formOnTop = (s: { design?: unknown }) => s.design === "form"

export function PageTop({ k, s, site }: SectionProps<HeaderData>) {
  return (
    <Top
      k={k}
      s={s}
      site={site}
      buttons={[
        { field: "button", label: s.button, href: FORM_LINK },
        { field: "second", label: s.second, href: hrefOf(s.secondLink, site), look: "line" },
      ]}
    />
  )
}

export function Hero({ k, s, site }: SectionProps<SectionData<"home.hero">>) {
  return (
    <Top
      k={k}
      s={s}
      site={site}
      home
      buttons={[
        { field: "primaryCta", label: s.primaryCta, href: formOnTop(s) ? FORM_LINK : site.paths.quote },
        site.home.includes("home.packages")
          ? { field: "secondaryCta", label: s.secondaryCta, href: "#packages", look: "line" }
          : { field: "", label: "See the menu", href: site.paths.menu, look: "line" },
      ]}
    />
  )
}
