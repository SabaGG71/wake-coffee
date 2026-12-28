import Image from "next/image"
import { Action, BIG_CARD, Section, roomOf, type SectionProps } from "@/components/section"
import { Awning } from "@/components/blocks/awning"
import { Ripples, Wave } from "@/components/blocks/wave"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import type { BlockData } from "@/cms/blocks"
import { hrefOf } from "@/cms/links"
import { backgroundHex, boxSurface } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

type Props = SectionProps<BlockData<"cta">>

const SIZES = {
  box: "text-[length:calc(clamp(2rem,4vw,3rem)*var(--heading,1))]",
  band: "text-[length:calc(clamp(2.5rem,6vw,4.5rem)*var(--heading,1))]",
  stand: "text-[length:calc(clamp(2.25rem,4.6vw,3.5rem)*var(--heading,1))]",
}

function Words({ k, s, size }: Pick<Props, "k" | "s"> & { size: string }) {
  return (
    <>
      {s.title && (
        <h2 className={cn("display", size)} {...cms(k, "title")}>
          {s.title}
        </h2>
      )}
      {s.body && (
        <p className="mt-4 max-w-2xl text-lg leading-[1.7] text-slate" {...cms(k, "body")}>
          {s.body}
        </p>
      )}
    </>
  )
}

function Buttons({ k, s, site, className }: Props & { className?: string }) {
  const href = hrefOf(s.buttonLink, site)
  const { phone, phoneHref } = site.contact
  const call = s.phone && phoneHref
  if (!(s.button && href) && !call) return null
  return (
    <div className={cn("flex shrink-0 flex-wrap items-center gap-x-6 gap-y-4", className)}>
      <Action k={k} field="button" label={s.button} href={href} />
      {call && (
        <a href={phoneHref} className="font-heading text-xl font-bold whitespace-nowrap text-teal-deep link-underline">
          {phone}
        </a>
      )}
    </div>
  )
}

// A stand of its own: the striped awning over a box, the mascot beside the words.
function Stand(props: Props) {
  const { k, s, site } = props
  const mascot = s.mascot ? findBrand("mascot") : null
  return (
    <Section k={k} s={s} site={site} className="py-16 lg:py-24">
      <div className="shell">
        <div className="mx-auto max-w-5xl pr-1.5">
          <Awning wide className="-mx-1.5 sm:-mx-3" />
          <div className={cn(BIG_CARD, "relative -mt-10 rounded-t-none px-6 pt-20 pb-10 text-center sm:px-12 sm:pt-28 sm:pb-14")} style={boxSurface(s.boxColor)}>
            <div className={cn("mx-auto max-w-2xl *:mx-auto", mascot && "lg:max-w-[38rem]")}>
              <Words k={k} s={s} size={SIZES.stand} />
            </div>
            <Buttons {...props} className="mt-8 justify-center" />
            {mascot && <Image src={mascot} alt="" width={801} height={900} className="mx-auto mt-8 h-32 w-auto lg:absolute lg:right-9 lg:bottom-3 lg:mt-0 lg:h-44" />}
          </div>
        </div>
      </div>
    </Section>
  )
}

// The wave of the logo across the page, the mascot on its crest, the words in the water.
const WAVE = "h-[clamp(3.5rem,8.5vw,7.5rem)]"

function OnWave(props: Props) {
  const { k, s, site } = props
  const mascot = s.mascot ? findBrand("mascot") : null
  return (
    <Section k={k} s={s} site={site} bleed className={cn("overflow-clip", mascot ? "pt-36 sm:pt-48 lg:pt-60" : "pt-12 lg:pt-16")}>
      <div className="relative">
        {mascot && <Image src={mascot} alt="" width={801} height={900} className="absolute bottom-[74%] left-[71.5%] z-10 h-28 w-auto max-w-none -translate-x-1/2 sm:h-40 lg:h-52" />}
        <Wave color={backgroundHex(s.boxColor) ?? "#e3f6f4"} className={WAVE} />
      </div>
      <div className="on-light relative -mt-px" style={boxSurface(s.boxColor)}>
        <Ripples className={cn("absolute inset-x-0 bottom-full text-ink/25", WAVE)} />
        <div {...roomOf(s)} className="relative pt-10 pb-16 lg:pt-14 lg:pb-24">
          <div className="shell flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
            <div className="max-w-4xl">
              <Words k={k} s={s} size={SIZES.band} />
            </div>
            <Buttons {...props} />
          </div>
        </div>
      </div>
    </Section>
  )
}

export function Cta(props: Props) {
  const { k, s, site } = props
  if (s.design === "awning") return <Stand {...props} />
  if (s.design === "wave") return <OnWave {...props} />

  if (s.design === "band") {
    return (
      <Section k={k} s={s} site={site} className="py-16 lg:py-24">
        <div className="shell flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <div className="max-w-4xl">
            <Words k={k} s={s} size={SIZES.band} />
          </div>
          <Buttons {...props} />
        </div>
      </Section>
    )
  }

  if (s.design === "photo") {
    const left = s.photoSide === "left"
    return (
      <Section k={k} s={s} site={site} className="py-16 lg:py-20">
        <div className="shell">
          <div className={cn(BIG_CARD, "grid", s.photo.src && "lg:grid-cols-2")} style={boxSurface(s.boxColor)}>
            <div className="flex flex-col items-start justify-center p-8 sm:p-12 lg:p-14">
              <div>
                <Words k={k} s={s} size={SIZES.box} />
              </div>
              <Buttons {...props} className="mt-8" />
            </div>
            {s.photo.src && (
              <Photo
                image={s.photo}
                edit={mark(k, "photo")}
                label={s.title}
                sizes="(min-width: 1024px) 42rem, 92vw"
                still={site.still}
                tone="tile"
                className={cn("aspect-[16/10] border-(--frame) max-lg:border-t-2 lg:aspect-auto lg:min-h-[24rem]", left ? "lg:order-first lg:border-r-2" : "lg:border-l-2")}
              />
            )}
          </div>
        </div>
      </Section>
    )
  }

  return (
    <Section k={k} s={s} site={site} className="py-16 lg:py-20">
      <div className="shell">
        <div className={cn(BIG_CARD, "flex flex-col gap-6 p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between")} style={boxSurface(s.boxColor)}>
          <div className="max-w-2xl">
            <Words k={k} s={s} size={SIZES.box} />
          </div>
          <Buttons {...props} className="self-start lg:self-auto" />
        </div>
      </div>
    </Section>
  )
}
