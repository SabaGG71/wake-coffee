import { cms, cmsSection } from "@/cms/visual"
import { getSection } from "@/cms/content"

export async function Reviews() {
  const s = await getSection("home.reviews")
  const reviews = s.quotes.map((q, index) => ({ text: q.text, index })).filter((q) => q.text)
  if (!reviews.length) return null
  return (
    <section {...cmsSection("home.reviews")} className="shell py-20 lg:py-24">
      <p className="eyebrow" {...cms("home.reviews", "eyebrow")}>
        {s.eyebrow}
      </p>
      <div className="mt-10 grid gap-12 md:grid-cols-2 md:gap-16">
        {reviews.map((quote) => (
          <figure key={quote.index}>
            <div className="h-1 w-16 rounded-full bg-gold" />
            <blockquote className="mt-6 font-heading text-[clamp(1.375rem,2.4vw,1.875rem)] leading-[1.3] font-semibold tracking-[-0.015em] text-ink">
              “<span {...cms("home.reviews", `quotes.${quote.index}.text`)}>{quote.text}</span>”
            </blockquote>
          </figure>
        ))}
      </div>
    </section>
  )
}
