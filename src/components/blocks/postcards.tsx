import Image from "next/image"
import { CARD } from "@/components/section"
import { cn } from "@/lib/utils"
import { site as brand } from "@/content/site"
import { findBrand } from "@/lib/assets"
import type { Site } from "@/cms/rows"
import { boxSurface } from "@/cms/surface"
import { cms } from "@/cms/visual"

// Reviews as the postcards they'd be: what people wrote on the left, the stamp
// and the address of the café on the right.

type Quote = { text: string; name: string; detail: string; index: number }

// The scalloped edge of a stamp: a row of round holes along every side.
const PERFORATED = {
  mask: "radial-gradient(circle, #0000 3.5px, #000 4px) -6px -6px / 12px 12px",
  WebkitMask: "radial-gradient(circle, #0000 3.5px, #000 4px) -6px -6px / 12px 12px",
}

function Stamp() {
  const mascot = findBrand("mascot")
  return (
    <span className="block bg-(--wake-gold) p-[9px]" style={PERFORATED}>
      <span className="flex h-[5.25rem] w-[4.25rem] items-center justify-center border-2 border-(--wake-ink) bg-mint">
        {mascot && <Image src={mascot} alt="" width={801} height={900} sizes="96px" className="h-[4.25rem] w-auto" />}
      </span>
    </span>
  )
}

// Rolled over the stamp: where it was sent from, and the wavy lines.
function Postmark({ id, place }: { id: string; place: string }) {
  const size = Math.min(9.5, 220 / place.length)
  return (
    <svg viewBox="0 0 176 84" className="h-[5.25rem] w-44 overflow-visible text-ink opacity-55" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="42" cy="42" r="39" />
      <circle cx="42" cy="42" r="23" />
      <path id={id} d="M42 70A28 28 0 1 1 42.1 70" stroke="none" />
      <text fill="currentColor" stroke="none" fontSize={size} className="font-sans font-bold tracking-[0.08em] uppercase">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {place}
        </textPath>
      </text>
      <path d="M28 38q7 -6 14 0t14 0M28 47q7 -6 14 0t14 0" />
      {[24, 36, 48, 60].map((y) => (
        <path key={y} d={`M88 ${y}q11 -9 22 0t22 0t22 0t22 0`} />
      ))}
    </svg>
  )
}

function Postcard({ k, quote, color, site }: { k: string; quote: Quote; color: string; site: Site }) {
  const { base, instagram } = site.contact
  return (
    <figure className={cn(CARD, "grid gap-x-8 gap-y-6 rounded-xl p-6 sm:grid-cols-[1.45fr_1fr] sm:p-8")} style={boxSurface(color)}>
      <div className="flex flex-col max-sm:order-last">
        <blockquote className={cn("font-script leading-[1.12] font-semibold text-ink", quote.text.length > 170 ? "text-2xl sm:text-[1.625rem]" : "text-[1.75rem] sm:text-[2.125rem]")}>
          <span {...cms(k, `quotes.${quote.index}.text`)}>{quote.text}</span>
        </blockquote>
        {(quote.name || quote.detail) && (
          <figcaption className="mt-auto pt-6 text-[0.9375rem] leading-snug">
            {quote.name && (
              <span className="block font-heading font-bold text-ink" {...cms(k, `quotes.${quote.index}.name`)}>
                {quote.name}
              </span>
            )}
            {quote.detail && (
              <span className="mt-0.5 block text-slate" {...cms(k, `quotes.${quote.index}.detail`)}>
                {quote.detail}
              </span>
            )}
          </figcaption>
        )}
      </div>
      <div aria-hidden className="relative flex flex-col justify-between gap-8 sm:border-l-2 sm:border-ink/15 sm:pl-8">
        <div className="relative flex items-start justify-end">
          <span className="absolute top-3 right-7 z-10">
            <Postmark id={`postmark-${k.replace(".", "-")}-${quote.index}`} place={base} />
          </span>
          <Stamp />
        </div>
        <ul className="font-script text-2xl leading-none font-semibold text-ink max-sm:hidden">
          {[brand.name, base, instagram].filter(Boolean).map((line) => (
            <li key={line} className="border-b-2 border-ink/15 pt-3 pb-1.5 whitespace-nowrap">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </figure>
  )
}

export function Postcards({ k, quotes, color, site }: { k: string; quotes: Quote[]; color: string; site: Site }) {
  return (
    <ul className={cn("grid gap-7", quotes.length > 1 ? "xl:grid-cols-2" : "max-w-3xl")}>
      {quotes.map((quote) => (
        <li key={quote.index} className="*:h-full">
          <Postcard k={k} quote={quote} color={color} site={site} />
        </li>
      ))}
    </ul>
  )
}
