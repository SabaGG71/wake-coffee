import { Mascot } from "@/components/logo"
import { Anchor, H2, Section, TextLink, type SectionProps } from "@/components/section"
import { hrefOf } from "@/cms/links"
import type { SectionData } from "@/cms/sections"
import { cms } from "@/cms/visual"

export function Events({ k, s, site }: SectionProps<SectionData<"home.events">>) {
  return (
    <Section k={k} s={s} site={site} anchor="events" className="relative overflow-hidden py-20 lg:py-28">
      {s.mascot && <Mascot className="absolute -right-20 -bottom-16 size-[28rem] opacity-[0.07]" />}

      <div className="relative shell grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          {/* The brand's script accent, used once, as in Adam's "One standard". */}
          {s.script && (
            <p className="font-script text-3xl font-semibold text-teal-deep" {...cms(k, "script")}>
              {s.script}
            </p>
          )}
          <h2 className={`${H2} not-first:mt-3`} {...cms(k, "title")}>
            {s.title}
          </h2>
          {s.intro && (
            <p className="mt-6 max-w-md text-lg leading-[1.7] text-slate" {...cms(k, "intro")}>
              {s.intro}
            </p>
          )}
          {/* Proof from Adam: real names, as plain text. */}
          {s.pastNames && (
            <div className="mt-8 max-w-md border-t border-ink/15 pt-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-slate/80 uppercase" {...cms(k, "pastLabel")}>
                {s.pastLabel}
              </p>
              <p className="mt-2 font-heading text-lg leading-snug font-bold" {...cms(k, "pastNames")}>
                {s.pastNames}
              </p>
              {s.pastLine && (
                <p className="mt-1 text-slate" {...cms(k, "pastLine")}>
                  {s.pastLine}
                </p>
              )}
            </div>
          )}
          <TextLink k={k} field="cta" label={s.cta} href={site.paths.quote} className="mt-8 inline-block" />
        </div>

        <ul className="border-t border-ink/15">
          {s.events.map((event, i) => {
            const href = hrefOf(event.link ?? "", site)
            const name = <span {...cms(k, `events.${i}.name`)}>{event.name}</span>
            return (
              <li key={i} className="border-b border-ink/15 py-6">
                <h3 className="font-heading text-xl font-bold tracking-[-0.01em] sm:text-2xl">
                  {href ? (
                    <Anchor href={href} className="text-teal-deep link-underline">
                      {name}
                    </Anchor>
                  ) : (
                    name
                  )}
                </h3>
                <p className="mt-1.5 text-slate" {...cms(k, `events.${i}.line`)}>
                  {event.line}
                </p>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}
