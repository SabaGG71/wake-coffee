import Image from "next/image"
import { PlusIcon } from "lucide-react"
import { Heading, Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import type { BlockData } from "@/cms/blocks"
import { RichText } from "@/cms/rich"
import { isDarkBackground } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

type Props = SectionProps<BlockData<"faq">>

// Native <details>: every answer stays in the HTML for search engines.
function Folded({ k, s }: Pick<Props, "k" | "s">) {
  return (
    <div className="border-t-2 border-ink">
      {s.items.map((item, i) => (
        <details key={i} className="group border-b border-ink/15">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
            <h3 className="font-heading text-lg leading-snug font-bold text-ink sm:text-xl" {...cms(k, `items.${i}.question`)}>
              {item.question}
            </h3>
            <PlusIcon className="size-5 shrink-0 text-teal-deep transition-transform duration-200 group-open:rotate-45" aria-hidden />
          </summary>
          <RichText value={item.answer} edit={mark(k, `items.${i}.answer`)} className="max-w-2xl space-y-3 pr-10 pb-7 text-[1.0625rem] leading-[1.75] text-slate" />
        </details>
      ))}
    </div>
  )
}

function Open({ k, s }: Pick<Props, "k" | "s">) {
  return (
    <div className={cn("grid gap-x-16 gap-y-10", s.items.length > 1 && "md:grid-cols-2")}>
      {s.items.map((item, i) => (
        <div key={i} className="border-t-2 border-ink pt-5">
          <h3 className="font-heading text-lg leading-snug font-bold text-ink sm:text-xl" {...cms(k, `items.${i}.question`)}>
            {item.question}
          </h3>
          <RichText value={item.answer} edit={mark(k, `items.${i}.answer`)} className="mt-3 space-y-3 text-[1.0625rem] leading-[1.75] text-slate" />
        </div>
      ))}
    </div>
  )
}

// The guest asks, the mascot answers. Every answer shows.
function Chat({ k, s }: Pick<Props, "k" | "s">) {
  const mascot = findBrand("mascot")
  const asked = isDarkBackground(s.background) ? "bg-gold text-ink" : "bg-teal-deep text-white"
  return (
    <div className="on-light space-y-7">
      {s.items.map((item, i) => (
        <div key={i}>
          <h3
            className={cn("ml-auto w-fit max-w-[85%] rounded-[1.5rem] rounded-br-md border-2 border-ink px-5 py-3 font-heading text-lg leading-snug font-bold sm:px-6 sm:text-xl", asked)}
            {...cms(k, `items.${i}.question`)}
          >
            {item.question}
          </h3>
          <div className="mt-3 flex items-end gap-3 sm:gap-4">
            <span aria-hidden className="relative size-11 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-tile sm:size-14">
              {mascot && <Image src={mascot} alt="" width={801} height={900} sizes="96px" className="absolute top-[7%] left-1/2 h-auto w-[125%] max-w-none -translate-x-[53%]" />}
            </span>
            <RichText
              value={item.answer}
              edit={mark(k, `items.${i}.answer`)}
              className="max-w-[34rem] space-y-3 rounded-[1.5rem] rounded-bl-md border-2 border-ink bg-white px-5 py-4 text-[1.0625rem] leading-[1.65] text-ink sm:px-6"
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export function Faq({ k, s, site }: Props) {
  const heading = <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-28">
      {s.design === "center" ? (
        <div className="shell">
          <div className="mx-auto max-w-3xl">
            <div className="mb-10 text-center lg:mb-12">{heading}</div>
            <Folded k={k} s={s} />
          </div>
        </div>
      ) : s.design === "chat" ? (
        <div className="shell grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div>{heading}</div>
          <Chat k={k} s={s} />
        </div>
      ) : s.design === "open" ? (
        <div className="shell">
          <div className="mb-10 max-w-3xl lg:mb-14">{heading}</div>
          <Open k={k} s={s} />
        </div>
      ) : (
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">{heading}</div>
          <Folded k={k} s={s} />
        </div>
      )}
    </Section>
  )
}
