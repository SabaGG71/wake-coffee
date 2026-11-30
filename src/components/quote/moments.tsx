import { Photo } from "@/components/photo"
import { cms, cmsList, cmsSection } from "@/cms/visual"
import { getSection } from "@/cms/content"

// Real event photos under the form: what the quote turns into.
export async function Moments() {
  const s = await getSection("quote.moments")
  const items = s.items.map((m, index) => ({ ...m, index })).filter((m) => m.image.src)
  if (!items.length) return null

  return (
    <section {...cmsSection("quote.moments")} className="shell pb-20 lg:pb-28">
      <h2 className="display max-w-2xl text-[clamp(1.875rem,3.6vw,2.75rem)]" {...cms("quote.moments", "title")}>
        {s.title}
      </h2>
      <ul {...cmsList("quote.moments:items", "grid", "3 / 4")} className="mt-8 grid grid-cols-3 gap-3 sm:gap-6 lg:mt-10 lg:gap-8">
        {items.map((m, i) => (
          <li key={`${m.image.src}-${i}`}>
            <Photo
              name={m.image.src}
              edit={`quote.moments:items.${m.index}.image`}
              label={m.caption}
              alt={m.image.alt}
              sizes="(min-width: 1024px) 26rem, 31vw"
              tone="tile"
              className="aspect-[3/4] rounded-xl border-2 border-ink shadow-[4px_4px_0_0_var(--color-ink)] sm:rounded-[1.5rem] sm:shadow-[6px_6px_0_0_var(--color-ink)] lg:aspect-[4/5]"
            />
            {m.caption && (
              <p className="mt-3 font-heading text-sm font-bold text-ink sm:mt-4 sm:text-base" {...cms("quote.moments", `items.${m.index}.caption`)}>
                {m.caption}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
