import Image from "next/image"
import Link from "next/link"
import { PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { findBrand } from "@/lib/assets"
import { getBlock, getPaths } from "@/cms/content"
import { resolveHref, type PagePaths } from "@/cms/paths"
import { RichText } from "@/cms/rich"
import { anchorFor, type BlockData } from "@/cms/blocks"
import { cms, cmsList, cmsSection } from "@/cms/visual"

// Sections added in the editor, in the site's own look. Each one carries the
// same marks as the built-in sections, so it can be edited on the page.

function Root({ id, type, className, children }: { id: string; type: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={anchorFor(id)} {...cmsSection(id)} data-cms-type={type} className={className}>
      {children}
    </section>
  )
}

function Heading({ id, eyebrow, title }: { id: string; eyebrow?: string; title: string }) {
  return (
    <>
      {eyebrow && (
        <p className="eyebrow" {...cms(id, "eyebrow")}>
          {eyebrow}
        </p>
      )}
      <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms(id, "title")}>
        {title}
      </h2>
    </>
  )
}

const backgrounds: Record<string, string> = { paper: "", mint: "bg-mint", sand: "bg-sand" }

function TextPhoto({ id, s, paths }: { id: string; s: BlockData<"textPhoto">; paths: PagePaths }) {
  const photo = s.photo.src
  return (
    <Root id={id} type="textPhoto" className={cn("py-20 lg:py-28", backgrounds[s.background])}>
      <div className={cn("shell grid items-center gap-14 lg:gap-20", photo && "lg:grid-cols-2")}>
        {photo && (
          <Photo
            name={photo}
            edit={`${id}:photo`}
            label={s.title}
            alt={s.photo.alt}
            sizes="(min-width: 1024px) 34rem, 92vw"
            tone="tile"
            className={cn(
              "mx-auto aspect-[4/5] w-full max-w-[34rem] rounded-[1.75rem] border-2 border-ink hard-shadow lg:mx-0",
              s.photoSide === "right" && "lg:order-2 lg:justify-self-end",
            )}
          />
        )}
        <div className={cn(!photo && "max-w-3xl")}>
          <Heading id={id} eyebrow={s.eyebrow} title={s.title} />
          <RichText
            value={s.body}
            edit={`${id}:body`}
            className="mt-6 max-w-[36rem] space-y-4 text-[1.0625rem] leading-[1.75] text-slate sm:text-lg"
          />
          {s.button && (
            <Button asChild size="xl" className="mt-9">
              <Link href={resolveHref(s.buttonLink, paths)}>
                <span {...cms(id, "button")}>{s.button}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Root>
  )
}

const bands: Record<string, string> = {
  gold: "bg-gold text-ink",
  mint: "bg-mint text-ink",
  teal: "bg-teal-deep text-white",
  ink: "bg-ink text-white",
}

function Statement({ id, s }: { id: string; s: BlockData<"statement"> }) {
  const mascot = findBrand("mascot")
  return (
    <Root id={id} type="statement" className={cn("border-y-2 border-ink", bands[s.background] ?? bands.gold)}>
      <div className={cn("shell grid items-center gap-8 py-14 lg:py-16", s.mascot && mascot && "sm:grid-cols-[auto_1fr] sm:gap-12")}>
        {s.mascot && mascot && <Image src={mascot} alt="" width={801} height={900} className="h-32 w-auto sm:h-40 lg:h-48" />}
        <div>
          <h2 className="display text-[clamp(2.5rem,6vw,4.5rem)]" {...cms(id, "title")}>
            {s.title}
          </h2>
          {s.body && (
            <p className="mt-4 max-w-3xl text-[1.0625rem] leading-[1.7] opacity-80 sm:text-lg" {...cms(id, "body")}>
              {s.body}
            </p>
          )}
        </div>
      </div>
    </Root>
  )
}

const spans: Record<string, string> = { big: "col-span-2 row-span-2", tall: "row-span-2", wide: "col-span-2", "": "" }

function Gallery({ id, s }: { id: string; s: BlockData<"gallery"> }) {
  const items = s.items.map((item, index) => ({ ...item, index })).filter((item) => item.image.src)
  return (
    <Root id={id} type="gallery" className="shell py-20 lg:py-28">
      <Heading id={id} eyebrow={s.eyebrow} title={s.title} />
      <div
        {...cmsList(`${id}:items`, "grid")}
        className="mt-12 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:grid-cols-4 lg:auto-rows-[16rem]"
      >
        {items.map((item, i) => (
          <Photo
            key={`${item.image.src}-${i}`}
            name={item.image.src}
            edit={`${id}:items.${item.index}.image`}
            label={item.image.alt}
            alt={item.image.alt}
            sizes={item.span === "big" || item.span === "wide" ? "(min-width: 1024px) 40rem, 92vw" : "(min-width: 1024px) 20rem, 46vw"}
            className={cn("rounded-2xl border-2 border-ink", spans[item.span] ?? "")}
          />
        ))}
      </div>
    </Root>
  )
}

function Cards({ id, s }: { id: string; s: BlockData<"cards"> }) {
  return (
    <Root id={id} type="cards" className="shell py-20 lg:py-28">
      <div className="max-w-3xl">
        <Heading id={id} eyebrow={s.eyebrow} title={s.title} />
      </div>
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {s.items.map((item, i) => (
          <li key={`${item.title}-${i}`}>
            <div className="h-1 w-12 rounded-full bg-gold" />
            <h3 className="mt-4 font-heading text-xl font-bold text-ink" {...cms(id, `items.${i}.title`)}>
              {item.title}
            </h3>
            <p className="mt-1.5 text-[1.0625rem] leading-relaxed text-slate" {...cms(id, `items.${i}.line`)}>
              {item.line}
            </p>
          </li>
        ))}
      </ul>
    </Root>
  )
}

function Faq({ id, s }: { id: string; s: BlockData<"faq"> }) {
  return (
    <Root id={id} type="faq" className="shell py-20 lg:py-28">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Heading id={id} eyebrow={s.eyebrow} title={s.title} />
        </div>
        {/* Native <details>: every answer stays in the HTML for search engines. */}
        <div className="border-t-2 border-ink">
          {s.items.map((item, i) => (
            <details key={`${item.question}-${i}`} className="group border-b border-ink/15">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                <h3 className="font-heading text-lg leading-snug font-bold text-ink sm:text-xl" {...cms(id, `items.${i}.question`)}>
                  {item.question}
                </h3>
                <PlusIcon className="size-5 shrink-0 text-teal-deep transition-transform duration-200 group-open:rotate-45" aria-hidden />
              </summary>
              <RichText
                value={item.answer}
                edit={`${id}:items.${i}.answer`}
                className="max-w-2xl space-y-3 pr-10 pb-7 text-[1.0625rem] leading-[1.75] text-slate"
              />
            </details>
          ))}
        </div>
      </div>
    </Root>
  )
}

function Cta({ id, s, paths }: { id: string; s: BlockData<"cta">; paths: PagePaths }) {
  return (
    <Root id={id} type="cta" className="shell py-16 lg:py-20">
      <div className="flex flex-col gap-6 rounded-[1.75rem] border-2 border-ink bg-mint p-8 hard-shadow sm:p-12 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="display text-[clamp(2rem,4vw,3rem)]" {...cms(id, "title")}>
            {s.title}
          </h2>
          {s.body && (
            <p className="mt-4 text-lg leading-[1.7] text-slate" {...cms(id, "body")}>
              {s.body}
            </p>
          )}
        </div>
        {s.button && (
          <Button asChild size="xl" className="shrink-0 self-start lg:self-auto">
            <Link href={resolveHref(s.buttonLink, paths)}>
              <span {...cms(id, "button")}>{s.button}</span>
            </Link>
          </Button>
        )}
      </div>
    </Root>
  )
}

export async function Block({ id }: { id: string }) {
  const [block, paths] = await Promise.all([getBlock(id), getPaths()])
  if (!block) return null
  const s = block.data as never
  switch (block.type) {
    case "textPhoto":
      return <TextPhoto id={id} s={s} paths={paths} />
    case "statement":
      return <Statement id={id} s={s} />
    case "gallery":
      return <Gallery id={id} s={s} />
    case "cards":
      return <Cards id={id} s={s} />
    case "faq":
      return <Faq id={id} s={s} />
    case "cta":
      return <Cta id={id} s={s} paths={paths} />
  }
}
