"use client"

import { useRouter } from "next/navigation"
import { useId, useState, useTransition } from "react"
import { CalendarHeartIcon, CoffeeIcon, CopyIcon, LoaderCircleIcon, SquareIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { LayoutPage } from "@/cms/layout"
import type { PageInfo } from "@/cms/pages"
import { freeSlug, pageSlugProblem, type SlugPage } from "@/cms/paths"
import { STARTERS, isStarter, type StarterKey } from "@/cms/starters"
import { createPage } from "@/app/admin/page-actions"
import { SlugField, inputClass } from "@/components/admin/fields"
import { reach } from "@/components/admin/reach"
import { Card, btn } from "@/components/admin/ui"

type Existing = Pick<PageInfo, "key" | "name" | "slug" | "status">
const BUILT_IN: [LayoutPage, string][] = [
  ["home", "Home page"],
  ["menu", "Menu page"],
  ["quote", "Quote page"],
]

const ICONS: Record<StarterKey, typeof CoffeeIcon> = { service: CoffeeIcon, event: CalendarHeartIcon, blank: SquareIcon }

function Choice({ checked, onSelect, icon: Icon, label, description }: { checked: boolean; onSelect: () => void; icon: typeof CoffeeIcon; label: string; description: string }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-[border-color,background-color] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal",
        checked ? "border-teal bg-mint/50" : "border-ink/10 hover:border-ink/25",
      )}
    >
      <input type="radio" name="from" checked={checked} onChange={onSelect} className="sr-only" />
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", checked ? "bg-teal-deep text-white" : "bg-mint text-teal-deep")}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-[0.9375rem] font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-sm leading-relaxed text-slate">{description}</span>
      </span>
    </label>
  )
}

export function NewPage({ pages, builtIn, host, copy }: { pages: Existing[]; builtIn: Record<SlugPage, string>; host: string; copy: LayoutPage | null }) {
  const router = useRouter()
  const nameId = useId()
  const [from, setFrom] = useState<StarterKey | LayoutPage>(copy ?? "service")
  const [name, setName] = useState("")
  // Follows the name until it's typed by hand.
  const [typedSlug, setTypedSlug] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [pending, start] = useTransition()

  const slug = typedSlug ?? (name.trim() ? freeSlug(name, pages, builtIn) : "")
  const problem = typedSlug === null ? null : pageSlugProblem(typedSlug, null, pages, builtIn)
  const copying = !isStarter(from)

  const submit = () =>
    start(async () => {
      setError("")
      const result = await reach(createPage({ from, name, slug }))
      if (!result.ok) return setError(result.error)
      router.push(`/admin/pages/${result.data.page}`)
      router.refresh()
    })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (problem) e.currentTarget.querySelector<HTMLElement>("[aria-invalid]")?.focus()
        else if (!pending) submit()
      }}
      className="space-y-6"
    >
      <Card className="p-5 sm:p-7">
        <fieldset>
          <legend className="text-sm font-medium text-ink">Start from</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(Object.keys(STARTERS) as StarterKey[]).map((key) => (
              <Choice key={key} checked={from === key} onSelect={() => setFrom(key)} icon={ICONS[key]} label={STARTERS[key].label} description={STARTERS[key].description} />
            ))}
            <Choice
              checked={copying}
              onSelect={() => setFrom(copy ?? pages.at(-1)?.key ?? "home")}
              icon={CopyIcon}
              label="A copy of a page"
              description="Its sections, photos and order, under a new name and address."
            />
          </div>
          {copying && (
            <label className="mt-4 block">
              <span className="block text-sm font-medium text-ink">Page to copy</span>
              <select value={from} onChange={(e) => setFrom(e.target.value as LayoutPage)} className={cn(inputClass, "mt-1.5 h-10")}>
                {BUILT_IN.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
                {pages.map((page) => (
                  <option key={page.key} value={page.key}>
                    {page.name}
                    {page.status === "draft" ? " (draft)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
      </Card>

      <Card className="space-y-7 p-5 sm:p-7">
        <div>
          <label htmlFor={nameId} className="block text-sm font-medium text-ink">
            Page name
          </label>
          <p className="mt-0.5 mb-1.5 text-xs leading-relaxed text-slate">
            Use the words people search for, like “Wedding coffee catering”. It becomes the heading, and you can change both later.
          </p>
          <input id={nameId} value={name} maxLength={120} autoComplete="off" onChange={(e) => setName(e.target.value)} className={cn(inputClass, "h-10")} required />
        </div>
        <SlugField
          field={{ type: "slug", key: "slug", label: "Web address", help: "Made from the name. Lowercase letters, numbers and dashes." }}
          value={slug}
          onChange={setTypedSlug}
          host={host}
          problem={problem}
        />
      </Card>

      {error && (
        <p className="rounded-lg border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn(btn.base, btn.primary, "min-w-36")}>
        {pending ? (
          <>
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Creating…
          </>
        ) : (
          "Create the draft"
        )}
      </button>
    </form>
  )
}
