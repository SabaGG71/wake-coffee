import Link from "next/link"
import { Button } from "@/components/ui/button"
import { cms, cmsSection } from "@/cms/visual"
import { getPaths, getSection } from "@/cms/content"
import { RichText } from "@/cms/rich"

// A short intro, not a hero: the menu itself starts in the first screen.
export async function MenuIntro() {
  const paths = await getPaths()
  const s = await getSection("menu.intro")

  return (
    <section {...cmsSection("menu.intro")} className="shell flex flex-col gap-5 pt-8 pb-7 sm:pt-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:pt-12 lg:pb-9">
      <div className="max-w-3xl">
        <h1 className="display text-[clamp(2.25rem,6vw,3.5rem)] text-ink">
          <span {...cms("menu.intro", "title")}>{s.title}</span>{" "}
          <span className="text-teal" {...cms("menu.intro", "titleAccent")}>
            {s.titleAccent}
          </span>
        </h1>
        <RichText
          value={s.body}
          edit="menu.intro:body"
          className="mt-3 max-w-2xl space-y-3 text-[1.0625rem] leading-[1.65] text-slate sm:text-lg"
        />
      </div>
      <Button asChild size="xl" className="self-start lg:self-auto">
        <Link href={paths.quote}>
          <span {...cms("menu.intro", "button")}>{s.button}</span>
        </Link>
      </Button>
    </section>
  )
}
