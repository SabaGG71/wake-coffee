import { Action, Section, type SectionProps } from "@/components/section"
import { RichText } from "@/cms/rich"
import type { SectionData } from "@/cms/sections"
import { cms, mark } from "@/cms/visual"

// A short intro, not a hero: the menu itself starts in the first screen.
export function MenuIntro({ k, s, site }: SectionProps<SectionData<"menu.intro">>) {
  return (
    <Section k={k} s={s} site={site} className="pt-8 pb-7 sm:pt-10 lg:pt-12 lg:pb-9">
      <div className="shell flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div className="max-w-3xl">
          <h1 className="display text-[length:calc(clamp(2.25rem,6vw,3.5rem)*var(--heading,1))] text-ink">
            <span {...cms(k, "title")}>{s.title}</span>{" "}
            <span className="text-teal" {...cms(k, "titleAccent")}>
              {s.titleAccent}
            </span>
          </h1>
          <RichText value={s.body} edit={mark(k, "body")} className="mt-3 max-w-2xl space-y-3 text-[1.0625rem] leading-[1.65] text-slate sm:text-lg" />
        </div>
        <Action k={k} field="button" label={s.button} href={site.paths.quote} className="self-start lg:self-auto" />
      </div>
    </Section>
  )
}
