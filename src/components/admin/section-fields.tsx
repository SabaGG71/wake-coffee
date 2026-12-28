"use client"

import { useId } from "react"
import { cn } from "@/lib/utils"
import { applies, isDesign } from "@/cms/look"
import type { Field, Row } from "@/cms/types"
import { moveWithArrows } from "@/components/admin/arrows"
import { FieldControl } from "@/components/admin/fields"

// All the fields of a section: what it says under "Content", how it looks under
// "Design". Only the ones that matter with its other choices show.
export type FieldsTab = "content" | "design"

export function SectionFields({
  fields,
  value,
  tab,
  onTab,
  onChange,
}: {
  fields: Field[]
  value: Row
  tab: FieldsTab
  onTab: (tab: FieldsTab) => void
  onChange: (key: string, value: unknown) => void
}) {
  const id = useId()
  const shown = fields.filter((field) => applies(field, value))
  const tabs = [
    { key: "content", label: "Content", fields: shown.filter((field) => !isDesign(field)) },
    { key: "design", label: "Design", fields: shown.filter(isDesign) },
  ] as const
  const open = tabs.find((t) => t.key === tab)!

  return (
    <div>
      {tabs.every((t) => t.fields.length > 0) && (
        <div className="mb-6 grid grid-cols-2 rounded-lg bg-[#f0eee9] p-1 text-sm font-medium" role="tablist" aria-label="What to change" onKeyDown={moveWithArrows}>
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`${id}-${t.key}`}
              aria-selected={tab === t.key}
              tabIndex={tab === t.key ? 0 : -1}
              aria-controls={`${id}-fields`}
              onClick={() => onTab(t.key)}
              className={cn("rounded-md py-1.5 transition-colors", tab === t.key ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink")}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      <div id={`${id}-fields`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="space-y-7">
        {(open.fields.length ? open : tabs.find((t) => t.fields.length > 0))?.fields.map((field) => (
          <FieldControl key={field.key} field={field} value={value[field.key]} onChange={(v) => onChange(field.key, v)} />
        ))}
      </div>
    </div>
  )
}
