import { Action, Heading, PHOTO_FRAMES, PHOTO_SHAPES, Section, ShortPoints, TextLink, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { RichText } from "@/cms/rich"
import type { SectionData } from "@/cms/sections"
import { mark } from "@/cms/visual"

// "Coffee, plus a real menu": the line that sets them apart on wakeck.com.
export function Menu({ k, s, site }: SectionProps<SectionData<"home.menu">>) {
  const right = s.photoSide === "right"
  return (
    <Section k={k} s={s} site={site} anchor="menu" className="py-20 lg:py-28">
      <div className={cn("shell grid items-center gap-14 lg:gap-20", right ? "lg:grid-cols-[1.1fr_1fr]" : "lg:grid-cols-[1fr_1.1fr]")}>
        <Photo
          image={s.photo}
          edit={mark(k, "photo")}
          label="Photo"
          sizes="(min-width: 1024px) 34rem, 92vw"
          still={site.still}
          tone="tile"
          className={cn(
            "mx-auto w-full max-w-[34rem] lg:mx-0",
            PHOTO_SHAPES[s.photoShape] ?? PHOTO_SHAPES.tall,
            PHOTO_FRAMES[s.photoFrame],
            right && "lg:order-2 lg:justify-self-end",
          )}
        />

        <div>
          <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
          <RichText value={s.body} edit={mark(k, "body")} className="mt-6 max-w-[36rem] space-y-4 text-[1.0625rem] leading-[1.75] text-slate sm:text-lg" />
          <ShortPoints k={k} field="included" items={s.included} className="mt-10" />
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Action k={k} field="menuButton" label={s.menuButton} href={site.paths.menu} look="line" />
            <TextLink k={k} field="askLink" label={s.askLink} href={site.paths.quote} />
          </div>
        </div>
      </div>
    </Section>
  )
}
