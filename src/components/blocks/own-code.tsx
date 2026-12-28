import { Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import { ownCode } from "@/cms/own-code"
import { cms } from "@/cms/visual"

// A section from the client's own HTML and CSS. It can't reach out of its box:
// what sticks out is cut off, so nothing in it covers the rest of the page.
export function OwnCode({ k, s, site }: SectionProps<BlockData<"code">>) {
  const { html, css } = ownCode(s.html, s.css, `[data-own="${k}"]`)
  const wide = s.width === "wide"
  return (
    <Section k={k} s={s} site={site} className={cn("overflow-clip", !wide && "py-16 lg:py-24")}>
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      <div className={cn(!wide && "shell")}>
        <div data-own={k} {...cms(k, "html")} className="own-code isolate [contain:layout]" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </Section>
  )
}
