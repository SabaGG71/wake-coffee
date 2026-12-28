import { Anchor, CARD, Heading, OUTLINED, Section, columnsFor, type SectionProps } from "@/components/section"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import type { BlockData, Point } from "@/cms/blocks"
import { hrefOf } from "@/cms/links"
import { boxSurface } from "@/cms/surface"
import { cms, mark } from "@/cms/visual"

type Props = SectionProps<BlockData<"cards">>

// The title and the line of a point. With somewhere to go, the title is a link
// and the whole box around it works too (not in the editor, where a click on
// the line means the line).
function Words({ k, site, item, i, title }: { k: string; site: Props["site"]; item: Point; i: number; title: string }) {
  const href = hrefOf(item.link ?? "", site)
  const words = <span {...cms(k, `items.${i}.title`)}>{item.title}</span>
  return (
    <>
      {item.title && (
        <h3 className={cn("font-heading font-bold", title, !href && "text-ink")}>
          {href ? (
            <Anchor href={href} className={cn("text-teal-deep link-underline", !site.editing && "after:absolute after:inset-0")}>
              {words}
            </Anchor>
          ) : (
            words
          )}
        </h3>
      )}
      {item.line && (
        <p className="mt-1.5 text-[1.0625rem] leading-relaxed text-slate" {...cms(k, `items.${i}.line`)}>
          {item.line}
        </p>
      )}
    </>
  )
}

function Rows({ k, s, site }: Props) {
  return (
    <div className="shell grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
      <div>
        <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
        <Intro k={k} s={s} />
      </div>
      <ul className="self-start border-t-2 border-ink">
        {s.items.map((item, i) => (
          <li key={i} className="relative border-b border-ink/15 py-6">
            <Words k={k} site={site} item={item} i={i} title="text-xl tracking-[-0.01em] sm:text-2xl" />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Intro({ k, s }: Pick<Props, "k" | "s">) {
  if (!s.intro) return null
  return (
    <p className="mt-5 max-w-2xl text-lg leading-[1.7] text-slate" {...cms(k, "intro")}>
      {s.intro}
    </p>
  )
}

function Item({ k, s, site, item, i }: Props & { item: Point; i: number }) {
  if (s.design === "photos") {
    const photo = item.image?.src
    return (
      <li className={cn(CARD, "relative overflow-hidden")} style={boxSurface(s.boxColor)}>
        {(photo || site.editing) && (
          <Photo
            image={item.image ?? { src: "", alt: "" }}
            edit={mark(k, `items.${i}.image`)}
            label={item.title}
            sizes="(min-width: 1024px) 27rem, (min-width: 640px) 46vw, 92vw"
            still={site.still}
            tone="tile"
            className="aspect-[4/3] border-b-2 border-ink"
          />
        )}
        <div className="p-6 sm:p-7">
          <Words k={k} site={site} item={item} i={i} title="text-[1.375rem] leading-tight tracking-[-0.015em]" />
        </div>
      </li>
    )
  }
  if (s.design === "boxes") {
    return (
      <li className={cn(CARD, "relative p-6 sm:p-7")} style={boxSurface(s.boxColor)}>
        <Words k={k} site={site} item={item} i={i} title="text-xl leading-tight tracking-[-0.01em]" />
      </li>
    )
  }
  if (s.design === "steps") {
    return (
      <li className="relative">
        <span aria-hidden className={cn(OUTLINED, "mb-6 block text-6xl leading-none")}>
          0{i + 1}
        </span>
        <Words k={k} site={site} item={item} i={i} title="text-[1.375rem] tracking-[-0.015em]" />
      </li>
    )
  }
  return (
    <li className="relative">
      <div className="mb-4 h-1 w-12 rounded-full bg-gold" />
      <Words k={k} site={site} item={item} i={i} title="text-xl" />
    </li>
  )
}

export function Points(props: Props) {
  const { k, s, site } = props
  const boxed = s.design === "boxes" || s.design === "photos"
  const List = s.design === "steps" ? "ol" : "ul"
  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-28">
      {s.design === "rows" ? (
        <Rows {...props} />
      ) : (
        <div className="shell">
          <div className="max-w-3xl">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
            <Intro k={k} s={s} />
          </div>
          <List className={cn("mt-12 grid", boxed ? "gap-6 lg:gap-7" : "gap-10", columnsFor(s.columns, s.items.length))}>
            {s.items.map((item, i) => (
              <Item key={i} {...props} item={item} i={i} />
            ))}
          </List>
        </div>
      )}
    </Section>
  )
}
