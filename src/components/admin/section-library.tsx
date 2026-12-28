"use client"

import { useMemo, useRef, useState } from "react"
import { CodeXmlIcon, LoaderCircleIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { defFor } from "@/cms/blocks"
import { valueOf } from "@/cms/draft"
import { layoutOf, type LayoutPage } from "@/cms/layout"
import { presetsFor } from "@/cms/presets"
import { blockOf, siteOf, type Rows, type Site } from "@/cms/rows"
import type { Row } from "@/cms/types"
import { Dialog } from "@/components/admin/dialog"
import { Miniature } from "@/components/admin/miniature"
import { BlockView, SectionView } from "@/components/page-view"

type Props = {
  open: boolean
  busy?: boolean
  // Who sees the section once it's added.
  line: string
  rows: Rows
  page: LayoutPage
  onClose: () => void
  onPick: (row: Row) => void
  // Gives the top of the page another of its designs. Without it, they aren't here.
  onTop?: (design: string) => void
}

// The ready sections, each shown as it will look on the page.
export function SectionLibrary({ open, line, onClose, ...props }: Props) {
  return (
    <Dialog open={open} title="Add a section" line={line} onClose={onClose} className="max-h-[92dvh] sm:w-[min(72rem,94vw)]">
      <Groups {...props} />
    </Dialog>
  )
}

const ID = "block.00000000"

function Drawn({ row, site }: { row: Row; site: Site }) {
  return <BlockView id={ID} {...blockOf({ [ID]: row }, ID)!} site={site} />
}

// One ready section: its picture, its name, and the whole of it to click.
function Tile({ label, picked, disabled, onPick, children }: { label: string; picked?: boolean; disabled?: boolean; onPick: () => void; children: React.ReactNode }) {
  return (
    <div className="group relative [contain-intrinsic-size:auto_16rem] [content-visibility:auto]">
      <div className={cn("h-56 overflow-hidden rounded-xl border-2 bg-white transition-colors", picked ? "border-teal" : "border-white group-hover:border-teal")}>
        <Miniature>{children}</Miniature>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-ink" aria-hidden>
        {label}
        {picked && <span className="rounded-full bg-mint px-2 py-0.5 text-xs text-teal-deep">Now</span>}
      </p>
      <button
        type="button"
        disabled={disabled}
        aria-label={picked ? `${label}, now` : label}
        onClick={onPick}
        className="absolute inset-0 rounded-xl outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-teal"
      />
    </div>
  )
}

const TOP = "top"

// Custom code isn't a ready section like the rest, so an icon sets it apart.
function KindName({ kind }: { kind: { key: string; label: string } }) {
  return (
    <>
      {kind.key === "code" && <CodeXmlIcon className="size-4 shrink-0" aria-hidden />}
      {kind.label}
    </>
  )
}

function Groups({ busy, rows, page, onPick, onTop }: Omit<Props, "open" | "line" | "onClose">) {
  const groups = useMemo(() => presetsFor(rows, page), [rows, page])
  const site = useMemo(() => siteOf(rows, { still: true }), [rows])
  const { top } = layoutOf(page)
  const designs = defFor(top)?.fields.find((field) => field.type === "select" && field.pictures)
  const now = valueOf(rows, top)
  const kinds = [...groups.map(({ key, label }) => ({ key, label })), ...(onTop && designs ? [{ key: TOP, label: "Top of the page" }] : [])]
  const list = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(groups[0].key)

  const onScroll = () => {
    const top = list.current!.getBoundingClientRect().top + 80
    const headings = [...list.current!.querySelectorAll<HTMLElement>("[data-group]")]
    const passed = headings.filter((heading) => heading.getBoundingClientRect().top <= top)
    setCurrent((passed.at(-1) ?? headings[0]).dataset.group!)
  }

  return (
    <div className="grid h-[80dvh] min-h-0 grid-rows-[auto_minmax(0,1fr)] sm:grid-cols-[12rem_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)]">
      <nav aria-label="Kinds of sections" className="flex flex-wrap gap-1 border-b border-ink/10 p-3 sm:flex-col sm:flex-nowrap sm:border-r sm:border-b-0">
        {kinds.map((group) => (
          <button
            key={group.key}
            type="button"
            aria-current={current === group.key || undefined}
            onClick={() => list.current!.querySelector(`[data-group="${group.key}"]`)!.scrollIntoView()}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium whitespace-nowrap transition-colors sm:px-3 sm:py-2",
              current === group.key ? "bg-mint text-teal-deep" : "text-slate hover:bg-[#f0eee9] hover:text-ink",
            )}
          >
            <KindName kind={group} />
          </button>
        ))}
      </nav>
      <div ref={list} onScroll={onScroll} className="min-h-0 space-y-10 overflow-y-auto overscroll-contain bg-[#f0eee9] px-5 pt-1 pb-8">
        {groups.map((group) => (
          <section key={group.key} aria-label={group.label}>
            <h3 data-group={group.key} className="flex items-center gap-2 pt-5 pb-3 font-heading text-[0.9375rem] font-semibold text-ink">
              <KindName kind={group} />
            </h3>
            <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
              {group.presets.map((preset) => (
                <Tile key={preset.key} label={preset.label} disabled={busy} onPick={() => onPick(preset.row)}>
                  <Drawn row={preset.row} site={site} />
                </Tile>
              ))}
            </div>
          </section>
        ))}
        {onTop && designs?.type === "select" && (
          <section aria-label="Top of the page">
            <h3 data-group={TOP} className="pt-5 font-heading text-[0.9375rem] font-semibold text-ink">
              Top of the page
            </h3>
            <p className="pt-0.5 pb-3 text-sm text-slate">Changes how the top of this page looks. Its words and photos stay.</p>
            <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
              {designs.options.map(({ value, label }) => (
                <Tile key={value} label={label} picked={now.design === value} onPick={() => onTop(value)}>
                  <SectionView rows={{ ...rows, [top]: { ...now, design: value } }} id={top} site={site} />
                </Tile>
              ))}
            </div>
          </section>
        )}
      </div>
      {busy && (
        <p role="status" className="absolute inset-x-0 bottom-0 flex items-center gap-2 border-t border-ink/10 bg-white px-5 py-3 text-sm text-slate">
          <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Adding the section…
        </p>
      )}
    </div>
  )
}
