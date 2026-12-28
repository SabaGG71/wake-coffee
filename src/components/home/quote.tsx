import { QuoteForm } from "@/components/quote-form"
import { BIG_CARD, Heading, Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import type { SectionData } from "@/cms/sections"
import { boxSurface } from "@/cms/surface"
import { cms } from "@/cms/visual"

export function Quote({ k, s, site }: SectionProps<SectionData<"home.quote">>) {
  const { phone, phoneHref, email, base } = site.contact
  const contacts = [
    { label: "Call", value: phone, href: phoneHref },
    { label: "Email", value: email, href: `mailto:${email}` },
    { label: "Based in", value: base },
  ].filter((c) => c.value)

  return (
    <Section k={k} s={s} site={site} anchor="quote" className="pt-4 pb-24 lg:pb-32">
      <div className="shell">
        <div className={cn(BIG_CARD, "grid bg-white lg:grid-cols-[1.25fr_1fr]")}>
          <div className="border-b-2 border-(--wake-ink) p-8 sm:p-12 lg:border-r-2 lg:border-b-0" style={boxSurface(s.boxColor)}>
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} size="display text-[length:calc(clamp(2.25rem,4vw,3.25rem)*var(--heading,1))]" />
            <p className="mt-5 text-lg leading-[1.7] text-slate" {...cms(k, "body")}>
              {s.body}
            </p>

            <dl className="mt-10 space-y-5 border-t border-ink/15 pt-8">
              {contacts.map((c) => (
                <div key={c.label}>
                  <dt className="text-xs font-semibold tracking-[0.14em] text-slate/75 uppercase">{c.label}</dt>
                  <dd className="mt-1 font-heading text-lg font-bold text-ink">
                    {c.href ? (
                      <a href={c.href} className="transition-colors hover:text-teal-deep">
                        {c.value}
                      </a>
                    ) : (
                      c.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex items-center p-3 sm:p-8">
            <QuoteForm site={site} />
          </div>
        </div>
      </div>
    </Section>
  )
}
