import Link from "next/link"
import { Mascot } from "@/components/logo"
import { cms, cmsSection } from "@/cms/visual"
import { getPaths, getSection } from "@/cms/content"

const K = "home.events"

export async function Events() {
  const paths = await getPaths()
  const s = await getSection("home.events")

  return (
    <section id="events" {...cmsSection(K)} className="relative overflow-hidden bg-ink py-20 text-white lg:py-28">
      <Mascot className="absolute -right-20 -bottom-16 size-[28rem] opacity-[0.07]" />

      <div className="relative shell grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          {/* The brand's script accent, used once, as in Adam's "One standard". */}
          {s.script && (
            <p className="font-script text-3xl font-semibold text-seafoam" {...cms(K, "script")}>
              {s.script}
            </p>
          )}
          <h2 className="display mt-3 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms(K, "title")}>
            {s.title}
          </h2>
          {s.intro && (
            <p className="mt-6 max-w-md text-lg leading-[1.7] text-white/70" {...cms(K, "intro")}>
              {s.intro}
            </p>
          )}
          {/* Proof from Adam: real names, as plain text. */}
          {s.pastNames && (
            <div className="mt-8 max-w-md border-t border-white/15 pt-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-white/55 uppercase" {...cms(K, "pastLabel")}>
                {s.pastLabel}
              </p>
              <p className="mt-2 font-heading text-lg leading-snug font-bold" {...cms(K, "pastNames")}>
                {s.pastNames}
              </p>
              {s.pastLine && (
                <p className="mt-1 text-white/65" {...cms(K, "pastLine")}>
                  {s.pastLine}
                </p>
              )}
            </div>
          )}
          <Link href={paths.quote} className="mt-8 inline-block text-[1.0625rem] font-semibold text-seafoam link-underline">
            <span {...cms(K, "cta")}>{s.cta}</span>
          </Link>
        </div>

        <ul className="border-t border-white/15">
          {s.events.map((event, i) => (
            <li key={`${event.name}-${i}`} className="border-b border-white/15 py-6">
              <h3 className="font-heading text-xl font-bold tracking-[-0.01em] sm:text-2xl" {...cms(K, `events.${i}.name`)}>
                {event.name}
              </h3>
              <p className="mt-1.5 text-white/65" {...cms(K, `events.${i}.line`)}>
                {event.line}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
