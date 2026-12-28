import { CheckIcon } from "lucide-react"
import { Heading, Section, type SectionProps } from "@/components/section"
import { cn } from "@/lib/utils"
import type { BlockData } from "@/cms/blocks"
import type { TableValue } from "@/cms/types"
import { cms } from "@/cms/visual"

// A comparison cell: "yes" = ✓, "" = blank, "dots:1".."dots:3", or text as written.
function Cell({ value }: { value: string }) {
  if (value === "yes")
    return (
      <>
        <CheckIcon className="mx-auto size-5 stroke-[3] text-teal-deep" aria-hidden />
        <span className="sr-only">Yes</span>
      </>
    )
  if (!value) return <span className="sr-only">No</span>
  const dots = /^dots:([1-3])$/.exec(value)
  if (dots) {
    const n = Number(dots[1])
    return (
      <span role="img" aria-label={`${n} of 3`} className="inline-flex gap-1">
        {[1, 2, 3].map((d) => (
          <span key={d} className={cn("size-2.5 rounded-full border-2 border-teal-deep", d <= n ? "bg-teal-deep" : "bg-transparent")} />
        ))}
      </span>
    )
  }
  return <span className="text-sm font-medium whitespace-nowrap text-slate">{value}</span>
}

// Rows and columns with checkmarks. On phones the first column stays while the
// rest moves sideways.
export function ComparisonTable({ k, field, table, className }: { k: string; field: string; table: TableValue; className?: string }) {
  const { columns, rows } = table
  if (!columns.length || !rows.length) return null
  // relative: the hidden "Yes"/"No" labels are absolutely positioned and would
  // otherwise stretch the page sideways on phones.
  return (
    <div {...cms(k, field)} className={cn("on-light relative overflow-x-auto rounded-[1.5rem] border-2 border-ink bg-white shadow-[6px_6px_0_0_var(--color-ink)]", className)}>
      <table className={cn("w-full border-collapse text-left", columns.length > 2 && "min-w-[40rem]")}>
        <thead>
          <tr className="border-b-2 border-ink bg-mint">
            <th scope="col" className="sticky left-0 z-10 bg-mint p-4">
              <span className="sr-only">Feature</span>
            </th>
            {columns.map((col, i) => (
              <th key={i} scope="col" className="p-4 text-center font-heading text-[0.9375rem] leading-tight font-bold text-ink">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-ink/10 last:border-b-0">
              <th
                scope="row"
                className={cn("sticky left-0 z-10 bg-white p-4 text-[0.9375rem] font-semibold text-ink", columns.length > 2 && "whitespace-nowrap")}
              >
                {row.label}
              </th>
              {columns.map((_, c) => (
                <td key={c} className="p-4 text-center">
                  <Cell value={row.cells[c] ?? ""} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Table({ k, s, site }: SectionProps<BlockData<"table">>) {
  return (
    <Section k={k} s={s} site={site} className="py-20 lg:py-28">
      <div className="shell">
        {(s.eyebrow || s.title) && (
          <div className="mb-10 max-w-3xl lg:mb-12">
            <Heading k={k} eyebrow={s.eyebrow} title={s.title} />
          </div>
        )}
        {s.table.columns.length > 2 && <p className="mb-4 text-sm text-slate md:hidden">Swipe the table to see every column.</p>}
        <ComparisonTable k={k} field="table" table={s.table} />
      </div>
    </Section>
  )
}
