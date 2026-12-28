import { Button } from "@/components/ui/button"
import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { cms, cmsSection } from "@/cms/visual"
import { getHeader } from "@/cms/content"
import { FORM_LINK } from "@/cms/links"
import { RichText } from "@/cms/rich"

// The first section of a page made in the editor: the page's one main heading,
// a few lines and a photo. Its button never leaves the page: it scrolls to the
// quote form every such page ends with.
export async function PageTop({ id }: { id: string }) {
  const s = await getHeader(id)
  const photo = s.photo.src

  return (
    <section
      {...cmsSection(id)}
      className={cn("shell grid items-center gap-12 pt-10 pb-16 sm:pt-14 lg:gap-16 lg:pt-16 lg:pb-24", photo && "lg:grid-cols-[1.05fr_1fr]")}
    >
      <div className={cn(!photo && "max-w-4xl")}>
        {s.eyebrow && (
          <p className="eyebrow mb-5 text-balance" {...cms(id, "eyebrow")}>
            {s.eyebrow}
          </p>
        )}
        <h1 className="display text-[clamp(2.5rem,8.5vw,3.5rem)] text-ink lg:text-[64px]">
          <span {...cms(id, "title")}>{s.title}</span>
          {s.titleAccent && (
            <>
              {" "}
              <span className="text-teal" {...cms(id, "titleAccent")}>
                {s.titleAccent}
              </span>
            </>
          )}
        </h1>
        <RichText value={s.intro} edit={`${id}:intro`} className="mt-6 max-w-[34rem] space-y-4 text-lg leading-[1.7] text-slate sm:text-xl sm:leading-[1.65]" />
        {s.button && (
          <Button asChild size="xl" className="mt-9">
            <a href={FORM_LINK}>
              <span {...cms(id, "button")}>{s.button}</span>
            </a>
          </Button>
        )}
      </div>

      {photo && (
        <div className="pr-2.5 pb-2.5">
          <Photo
            name={photo}
            edit={`${id}:photo`}
            label={s.title}
            alt={s.photo.alt}
            sizes="(min-width: 1024px) 38rem, 92vw"
            preload
            tone="tile"
            className="aspect-[5/4] w-full rounded-[1.75rem] border-2 border-ink hard-shadow"
          />
        </div>
      )}
    </section>
  )
}
