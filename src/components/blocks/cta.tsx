import { Action, BIG_CARD, Section, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import { hrefOf } from "@/cms/links"
import { boxSurface } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

type Props = SectionProps<BlockData<"cta">>

const SIZES = {
  box: "text-[length:calc(clamp(2rem,4vw,3rem)*var(--heading,1))]",
  band: "text-[length:calc(clamp(2.5rem,6vw,4.5rem)*var(--heading,1))]",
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

export function Cta(props: Props) {
  const { k, s, site } = props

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
                className={cn("aspect-[16/10] border-ink max-lg:border-t-2 lg:aspect-auto lg:min-h-[24rem]", left ? "lg:order-first lg:border-r-2" : "lg:border-l-2")}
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
