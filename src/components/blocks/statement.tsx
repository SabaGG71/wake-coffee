import Image from "next/image"
import { Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import type { BlockData } from "@/cms/blocks"
import type { SectionData } from "@/cms/sections"
import { cms } from "@/cms/visual"

type Data = Omit<BlockData<"statement">, "align">

// One bold line across the page, between two ink lines, after the bottom of the
// printed lunch menu. The mascot walks across it the way he does there.
function Band({ k, s, site, center, mascot: size }: SectionProps<Data> & { center?: boolean; mascot: string }) {
  const mascot = s.mascot ? findBrand("mascot") : null
  return (
    <Section k={k} s={s} site={site} className="border-y-2 border-(--wake-ink) py-14 lg:py-16">
      <div className={cn("shell grid items-center gap-8", center ? "justify-items-center text-center" : mascot && "sm:grid-cols-[auto_1fr] sm:gap-12")}>
        {mascot && <Image src={mascot} alt="" width={801} height={900} className={cn("w-auto", size)} />}
        <div>
          <h2 className="display text-[length:calc(clamp(2.5rem,6vw,4.5rem)*var(--heading,1))]" {...cms(k, "title")}>
            {s.title}
          </h2>
          {s.body && (
            <p className={cn("mt-4 max-w-3xl text-[1.0625rem] leading-[1.7] opacity-80 sm:text-lg", center && "mx-auto")} {...cms(k, "body")}>
              {s.body}
            </p>
          )}
        </div>
      </div>
    </Section>
  )
}

export function Statement({ k, s, site }: SectionProps<BlockData<"statement">>) {
  return <Band k={k} s={s} site={site} center={s.align === "center"} mascot="h-32 sm:h-40 lg:h-48" />
}

export function Mission({ k, s, site }: SectionProps<SectionData<"menu.mission">>) {
  return <Band k={k} s={s} site={site} mascot="h-36 sm:h-44 lg:h-52" />
}
