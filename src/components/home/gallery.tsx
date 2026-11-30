import { Photo } from "@/components/photo"
import { cn } from "@/lib/utils"
import { cms, cmsList, cmsSection } from "@/cms/visual"
import { getSection } from "@/cms/content"
import { getContact } from "@/cms/seo"

const spans: Record<string, string> = {
  big: "col-span-2 row-span-2",
  tall: "row-span-2",
  wide: "col-span-2",
  "": "",
}

export async function Gallery() {
  const [gallery, contact] = await Promise.all([getSection("home.gallery"), getContact()])
  const items = gallery.items.map((item, index) => ({ ...item, index })).filter((item) => item.image.src)

  return (
    <section {...cmsSection("home.gallery")} className="shell py-20 lg:py-28">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow" {...cms("home.gallery", "eyebrow")}>
            {gallery.eyebrow}
          </p>
          <h2 className="display mt-4 text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms("home.gallery", "title")}>
            {gallery.title}
          </h2>
        </div>
        {contact.instagram && (
          <p className="shrink-0 text-[1.0625rem] text-slate">
            <span {...cms("home.gallery", "instagramLine")}>{gallery.instagramLine}</span>{" "}
            <span className="font-semibold text-ink">{contact.instagram}</span>
          </p>
        )}
      </div>

      <div
        {...cmsList("home.gallery:items", "grid")}
        className="mt-12 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:grid-cols-4 lg:auto-rows-[16rem]">
        {items.map((item, i) => (
          <Photo
            key={`${item.image.src}-${i}`}
            name={item.image.src}
            edit={`home.gallery:items.${item.index}.image`}
            label={item.image.alt}
            alt={item.image.alt}
            sizes={item.span === "big" || item.span === "wide" ? "(min-width: 1024px) 40rem, 92vw" : "(min-width: 1024px) 20rem, 46vw"}
            className={cn("rounded-2xl border-2 border-ink", spans[item.span] ?? "")}
          />
        ))}
      </div>
    </section>
  )
}
