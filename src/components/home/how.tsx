import { cn } from "@/lib/utils"
import { cms, cmsSection } from "@/cms/visual"
import { getSection } from "@/cms/content"
import { getContact } from "@/cms/seo"

export async function How() {
  const [how, contact] = await Promise.all([getSection("home.how"), getContact()])

  return (
    <section id="how" {...cmsSection("home.how")} className="shell py-20 lg:py-28">
      <p className="eyebrow" {...cms("home.how", "eyebrow")}>
        {how.eyebrow}
      </p>
      <h2 className="display mt-4 max-w-3xl text-[clamp(2.25rem,4.6vw,3.75rem)]" {...cms("home.how", "title")}>
        {how.title}
      </h2>

      <ol
        className={cn(
          "mt-14 grid gap-10 md:gap-0",
          how.steps.length === 4 ? "md:grid-cols-4" : how.steps.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3",
        )}
      >
        {how.steps.map((step, i) => (
          <li key={`${step.title}-${i}`} className={cn("md:px-8", i === 0 ? "md:pl-0" : "md:border-l md:border-ink/15")}>
            {/* Gold numerals with an ink outline, after Wavy's "SMASH." */}
            <span
              aria-hidden
              className="block font-heading text-6xl leading-none font-extrabold tracking-[-0.04em] text-gold [paint-order:stroke_fill] [-webkit-text-stroke:3px_var(--color-ink)]"
            >
              0{i + 1}
            </span>
            <h3 className="mt-6 font-heading text-[1.375rem] font-bold tracking-[-0.015em] text-ink" {...cms("home.how", `steps.${i}.title`)}>
              {step.title}
            </h3>
            <p className="mt-2 text-[1.0625rem] leading-[1.7] text-slate" {...cms("home.how", `steps.${i}.body`)}>
              {step.body}
            </p>
          </li>
        ))}
      </ol>

      {contact.phoneHref && (
        <p className="mt-14 border-t-2 border-ink pt-6 text-[1.0625rem] text-slate">
          <span {...cms("home.how", "callLine")}>{how.callLine}</span>{" "}
          <a href={contact.phoneHref} className="font-semibold text-teal-deep link-underline">
            {contact.phone}
          </a>
          .
        </p>
      )}
    </section>
  )
}
