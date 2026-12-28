import { FlashQuotes } from "@/components/home/flash-quotes"
import { site as details } from "@/content/site"
import type { Site } from "@/cms/rows"

// The quote form. The editor shows a picture of it instead: FlashQuotes counts
// every time the real one opens, and editing isn't a visit.
export function QuoteForm({ site }: { site: Site }) {
  if (!site.editing && !site.still) return <FlashQuotes formId={details.flashQuotesFormId} />
  return (
    <div className="mx-auto flex min-h-[32rem] w-full max-w-[400px] flex-col gap-5 p-4 select-none" aria-hidden>
      <div className="h-6 w-2/3 rounded-md bg-slate/15" />
      {["w-1/4", "w-1/3", "w-2/5", "w-1/4"].map((width, i) => (
        <div key={i}>
          <div className={`h-3 rounded ${width} bg-slate/15`} />
          <div className="mt-2 h-11 rounded-lg border border-slate/25 bg-white" />
        </div>
      ))}
      <div className="mt-1 h-11 rounded-lg bg-slate/20" />
      <p className="mt-auto text-center text-sm leading-relaxed text-slate">Your quote form shows here on the site.</p>
    </div>
  )
}
