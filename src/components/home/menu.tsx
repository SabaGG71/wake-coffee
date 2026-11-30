import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Photo } from "@/components/photo"
import { cms, cmsSection } from "@/cms/visual"
import { getPaths, getSection } from "@/cms/content"
import { RichText } from "@/cms/rich"

// "Coffee, plus a real menu": the line that sets them apart on wakeck.com.
export async function Menu() {
  const paths = await getPaths()
  const menu = await getSection("home.menu")

  return (
    <section id="menu" {...cmsSection("home.menu")} className="bg-mint py-20 lg:py-28">
      <div className="shell grid items-center gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <Photo
          name={menu.photo.src}
          edit="home.menu:photo"
          label="Photo"
          alt={menu.photo.alt}
          sizes="(min-width: 1024px) 34rem, 92vw"
          tone="tile"
          className="mx-auto aspect-[4/5] w-full max-w-[34rem] rounded-[1.75rem] border-2 border-ink hard-shadow lg:mx-0"
        />

        <div>
          <p className="eyebrow" {...cms("home.menu", "eyebrow")}>
            {menu.eyebrow}
          </p>
          <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms("home.menu", "title")}>
            {menu.title}
          </h2>
          <RichText
            value={menu.body}
            edit="home.menu:body"
            className="mt-6 max-w-[36rem] space-y-4 text-[1.0625rem] leading-[1.75] text-slate sm:text-lg"
          />

          {menu.included.length > 0 && (
            <ul className="mt-10 grid gap-6 sm:grid-cols-3">
              {menu.included.map((item, i) => (
                <li key={`${item.title}-${i}`}>
                  <div className="h-1 w-12 rounded-full bg-gold" />
                  <h3 className="mt-4 font-heading text-lg font-bold text-ink" {...cms("home.menu", `included.${i}.title`)}>
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed text-slate" {...cms("home.menu", `included.${i}.line`)}>
                    {item.line}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Button asChild size="xl" variant="line">
              <Link href={paths.menu}>
                <span {...cms("home.menu", "menuButton")}>{menu.menuButton}</span>
              </Link>
            </Button>
            <Link href={paths.quote} className="text-[1.0625rem] font-semibold text-teal-deep link-underline">
              <span {...cms("home.menu", "askLink")}>{menu.askLink}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
