import { Action, BIG_CARD, H2, Heading, PHOTO_FRAMES, PHOTO_SHAPES, Section, ShortPoints, type SectionProps } from "@/components/section"
import { CartWindow } from "@/components/blocks/awning"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import { hrefOf } from "@/cms/links"
import { RichText, isEmptyRich } from "@/cms/rich"
import { boxSurface } from "@/cms/surface"
import { mark } from "@/cms/visual"

type Props = SectionProps<BlockData<"textPhoto">>

function Body({ k, s, className }: Pick<Props, "k" | "s"> & { className?: string }) {
  if (isEmptyRich(s.body)) return null
  return (
    <RichText value={s.body} edit={mark(k, "body")} className={cn("max-w-[36rem] space-y-4 text-[1.0625rem] leading-[1.75] text-slate sm:text-lg", className)} />
  )
}

function Buttons({ k, s, site, className }: Props & { className?: string }) {
  const first = hrefOf(s.buttonLink, site)
  const second = hrefOf(s.secondLink, site)
  if (!(s.button && first) && !(s.second && second)) return null
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <Action k={k} field="button" label={s.button} href={first} look={s.buttonLook} />
      <Action k={k} field="second" label={s.second} href={second} look="line" />
    </div>
  )
}

function Words(props: Props) {
  const { k, s } = props
  return (
    <>
      <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
      <Body k={k} s={s} className="mt-6" />
      <ShortPoints k={k} field="points" items={s.points} className="mt-10" />
      <Buttons {...props} className="mt-9" />
    </>
  )
}

export function TextPhoto(props: Props) {
  const { k, s, site } = props
  const left = s.photoSide !== "right"
  const photo = s.photo.src

  if (s.design === "card") {
    return (
      <Section k={k} s={s} site={site} className="py-16 lg:py-24">
        <div className="shell">
          <div className={cn(BIG_CARD, "grid", photo && "lg:grid-cols-2")} style={boxSurface(s.boxColor)}>
            <div className="flex flex-col justify-center p-7 sm:p-12 lg:p-14">
              <div>
                <Words {...props} />
              </div>
            </div>
            {photo && (
              <Photo
                image={s.photo}
                edit={mark(k, "photo")}
                label={s.title}
                sizes="(min-width: 1024px) 42rem, 92vw"
                still={site.still}
                tone="tile"
                className={cn("aspect-[5/4] border-(--frame) max-lg:order-first max-lg:border-b-2 lg:aspect-auto lg:min-h-[30rem]", left ? "lg:order-first lg:border-r-2" : "lg:border-l-2")}
              />
            )}
          </div>
        </div>
      </Section>
    )
  }

  if (s.design === "wide") {
    return (
      <Section k={k} s={s} site={site} className="py-20 lg:py-28">
        <div className="shell">
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
            </div>
            <div className={cn(s.eyebrow && "lg:pt-9")}>
              <Body k={k} s={s} />
              <Buttons {...props} className="mt-8" />
            </div>
          </div>
          <ShortPoints k={k} field="points" items={s.points} className="mt-10 lg:gap-10" />
          {photo && (
            <div className="mt-12 pr-2.5">
              <Photo
                image={s.photo}
                edit={mark(k, "photo")}
                label={s.title}
                sizes="(min-width: 1344px) 80rem, 94vw"
                still={site.still}
                tone="tile"
                className={cn("aspect-[4/3] w-full rounded-[1.75rem] sm:aspect-[2/1] lg:aspect-[21/9]", PHOTO_FRAMES[s.photoFrame])}
              />
            </div>
          )}
        </div>
      </Section>
    )
  }

  if (s.design === "words") {
    const center = s.align === "center"
    return (
      <Section k={k} s={s} site={site} className="py-20 lg:py-28">
        <div className="shell">
          <div className={cn(center ? "mx-auto max-w-3xl text-center" : "grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr]")}>
            <div>
              <Heading k={k} eyebrow={s.eyebrow} title={s.title} size={H2} />
            </div>
            <div className={cn(!center && s.eyebrow && "lg:pt-9")}>
              <Body k={k} s={s} className={cn(center && "mx-auto mt-6")} />
              <ShortPoints k={k} field="points" items={s.points} className="mt-10" />
              <Buttons {...props} className={cn("mt-8", center && "justify-center")} />
            </div>
          </div>
        </div>
      </Section>
    )
  }

  if (s.design === "window" && photo) {
    return (
      <Section k={k} s={s} site={site} className="py-20 lg:py-28">
        <div className="shell grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <CartWindow className={cn("mx-auto w-full max-w-[38rem] lg:mx-0", !left && "lg:order-2 lg:justify-self-end")}>
            <Photo
              image={s.photo}
              edit={mark(k, "photo")}
              label={s.title}
              sizes="(min-width: 1024px) 34rem, 88vw"
              still={site.still}
              tone="tile"
              className="aspect-[6/5] border-x-2 border-(--wake-ink)"
            />
          </CartWindow>
          <div>
            <Words {...props} />
          </div>
        </div>
      </Section>
    )
  }

  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-28">
      <div className={cn("shell grid items-center gap-14 lg:gap-20", photo && "lg:grid-cols-2")}>
        {photo && (
          <Photo
            image={s.photo}
            edit={mark(k, "photo")}
            label={s.title}
            sizes="(min-width: 1024px) 34rem, 92vw"
            still={site.still}
            tone="tile"
            className={cn(
              "mx-auto w-full max-w-[34rem] lg:mx-0",
              PHOTO_SHAPES[s.photoShape] ?? PHOTO_SHAPES.tall,
              PHOTO_FRAMES[s.photoFrame],
              !left && "lg:order-2 lg:justify-self-end",
            )}
          />
        )}
        <div className={cn(!photo && "max-w-3xl")}>
          <Words {...props} />
        </div>
      </div>
    </Section>
  )
}
