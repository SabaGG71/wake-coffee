import { Heading, OUTLINED, Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import type { SectionData } from "@/cms/sections"
import { cms } from "@/cms/visual"

const COLUMNS: Record<number, string> = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" }

export function How({ k, s, site }: SectionProps<SectionData<"home.how">>) {
  const { phone, phoneHref } = site.contact
  return (
    <Section k={k} s={s} site={site} anchor="how" className="py-20 lg:py-28">
      <div className="shell">
        <Heading k={k} eyebrow={s.eyebrow} title={s.title} className="max-w-3xl" />

        <ol className={cn("mt-14 grid gap-10 md:gap-0", COLUMNS[s.steps.length])}>
          {s.steps.map((step, i) => (
            <li key={i} className={cn("md:px-8", i === 0 ? "md:pl-0" : "md:border-l md:border-ink/15")}>
              <span aria-hidden className={cn(OUTLINED, "block text-6xl leading-none")}>
                0{i + 1}
              </span>
              <h3 className="mt-6 font-heading text-[1.375rem] font-bold tracking-[-0.015em] text-ink" {...cms(k, `steps.${i}.title`)}>
                {step.title}
              </h3>
              <p className="mt-2 text-[1.0625rem] leading-[1.7] text-slate" {...cms(k, `steps.${i}.body`)}>
                {step.body}
              </p>
            </li>
          ))}
        </ol>

        {phoneHref && (
          <p className="mt-14 border-t-2 border-ink pt-6 text-[1.0625rem] text-slate">
            <span {...cms(k, "callLine")}>{s.callLine}</span>{" "}
            <a href={phoneHref} className="font-semibold text-teal-deep link-underline">
              {phone}
            </a>
            .
          </p>
        )}
      </div>
    </Section>
  )
}
