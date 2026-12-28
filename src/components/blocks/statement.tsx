import Image from "next/image"
import { Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import { findBrand, photoAt } from "@/lib/assets"
import type { BlockData } from "@/cms/blocks"
import type { SectionData } from "@/cms/sections"
import { cms } from "@/cms/visual"

type Data = Omit<BlockData<"statement">, "align" | "design" | "photo" | "photoZoom">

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

// The mascot with the line in a speech bubble.
function Bubble({ k, s, site }: SectionProps<Data>) {
  const mascot = findBrand("mascot")
  return (
    <Section k={k} s={s} site={site} className="py-16 lg:py-20">
      <div className="shell grid items-end gap-x-12 gap-y-9 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-x-16">
        {mascot && <Image src={mascot} alt="" width={801} height={900} className="ml-2 h-36 w-auto max-sm:order-last sm:mb-[-0.5rem] sm:h-52 lg:h-72" />}
        <div className="on-light relative mr-2.5 rounded-[1.75rem] border-2 border-ink bg-white p-7 hard-shadow sm:mb-16 sm:p-10 sm:text-center lg:mb-24 lg:px-14 lg:py-16">
          {/* The point of the bubble: down to him on a phone, to the left elsewhere. */}
          <svg viewBox="0 0 44 34" aria-hidden className="absolute top-[calc(100%-2px)] left-16 h-[2.125rem] w-11 overflow-visible sm:hidden">
            <path d="M1 1L8 32L43 1" fill="#ffffff" stroke="var(--wake-ink)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M2 0H42" stroke="#ffffff" strokeWidth="3" />
          </svg>
          <svg viewBox="0 0 40 48" aria-hidden className="absolute right-[calc(100%-2px)] bottom-10 h-12 w-10 overflow-visible max-sm:hidden">
            <path d="M39 1L1 46L39 35" fill="#ffffff" stroke="var(--wake-ink)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M40 2V34" stroke="#ffffff" strokeWidth="3" />
          </svg>
          <h2 className="display text-[length:calc(clamp(2.25rem,5.8vw,5rem)*var(--heading,1))]" {...cms(k, "title")}>
            {s.title}
          </h2>
          {s.body && (
            <p className="mx-auto mt-4 max-w-2xl text-[1.0625rem] leading-[1.7] text-slate sm:text-lg" {...cms(k, "body")}>
              {s.body}
            </p>
          )}
        </div>
      </div>
    </Section>
  )
}

// The line as wide as the page, with a photo showing through the letters.
function Letters({ k, s, site }: SectionProps<BlockData<"statement">>) {
  const center = s.align === "center"
  const photo = photoAt(s.photo.src, site.still ? 640 : 1200)
  const longest = Math.max(1, ...s.title.split(/\s+/).map((word) => word.length))
  // As big as fits: the whole line across the page, on a phone its longest word.
  const size = { "--line": `${Math.min(20, 165 / Math.max(s.title.length, 1)).toFixed(1)}cqw`, "--word": `${Math.min(32, 140 / longest).toFixed(1)}cqw` }
  return (
    <Section k={k} s={s} site={site} className="py-14 lg:py-20">
      <div className="shell">
        <div className={cn("@container", center && "text-center")}>
          <h2
            {...cms(k, "title")}
            className="display bg-teal bg-clip-text bg-center pt-[0.04em] pb-[0.2em] text-[length:calc(max(3rem,var(--word))*var(--heading,1))] text-balance text-transparent [paint-order:stroke_fill] [-webkit-text-stroke:2px_var(--color-ink)] sm:text-[length:calc(clamp(3.25rem,var(--line),18rem)*var(--heading,1))] sm:[-webkit-text-stroke:3px_var(--color-ink)]"
            style={
              {
                ...size,
                ...(photo && { backgroundImage: `url("${photo}")`, backgroundSize: s.photoZoom === "close" ? "145%" : "cover" }),
                ...(s.photo.focus && { backgroundPosition: s.photo.focus.replace(/\d+/g, "$&%") }),
              } as React.CSSProperties
            }
          >
            {s.title}
          </h2>
          {s.body && (
            <p className={cn("max-w-3xl text-lg leading-[1.65] text-slate sm:text-xl", center && "mx-auto")} {...cms(k, "body")}>
              {s.body}
            </p>
          )}
        </div>
      </div>
    </Section>
  )
}

export function Statement({ k, s, site }: SectionProps<BlockData<"statement">>) {
  if (s.design === "bubble") return <Bubble k={k} s={s} site={site} />
  if (s.design === "letters") return <Letters k={k} s={s} site={site} />
  return <Band k={k} s={s} site={site} center={s.align === "center"} mascot="h-32 sm:h-40 lg:h-48" />
}

export function Mission({ k, s, site }: SectionProps<SectionData<"menu.mission">>) {
  return <Band k={k} s={s} site={site} mascot="h-36 sm:h-44 lg:h-52" />
}
