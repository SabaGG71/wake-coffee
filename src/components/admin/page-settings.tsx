"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useId, useMemo, useState, useTransition } from "react"
import { CheckCircle2Icon, LoaderCircleIcon, Trash2Icon } from "lucide-react"
import { DESCRIPTION_MAX, PAGE_FIELDS, TITLE_MAX, pageDescription, pageTitle, type PageInfo, type PageInput } from "@/cms/pages"
import { pageSlugProblem, type SlugPage } from "@/cms/paths"
import type { CustomPage, ImageValue, Rich } from "@/cms/types"
import { deletePage, savePage, setPagePublished } from "@/app/admin/page-actions"
import { FieldControl, SlugField, inputClass } from "@/components/admin/fields"
import { Card, btn } from "@/components/admin/ui"
import { useUnsavedGuard } from "@/components/admin/use-unsaved-guard"
import { thumbnail } from "@/lib/assets"
import { cn } from "@/lib/utils"

type Props = {
  page: PageInfo
  others: { key: CustomPage; name: string; slug: string }[]
  builtIn: Record<SlugPage, string>
  host: string
  intro: Rich
  photo: ImageValue
  // What Google reads, as saved.
  schema: string
}

const inputOf = (page: PageInfo): PageInput => ({
  name: page.name,
  slug: page.slug,
  title: page.title,
  description: page.description,
  shareImage: page.shareImage,
  kind: page.kind,
  service: page.service,
  noindex: page.noindex,
  footer: page.footer,
})

// A text field that says how much of it Google has room for.
function CountedField({ field, value, onChange, max, placeholder }: { field: { label: string; help?: string; multiline?: boolean }; value: string; onChange: (value: string) => void; max: number; placeholder: string }) {
  const id = useId()
  const length = value.trim().length
  const Input = field.multiline ? "textarea" : "input"
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-4">
        <div>
          <label htmlFor={id} className="block text-sm font-medium text-ink">
            {field.label}
          </label>
          <p className="mt-0.5 text-xs leading-relaxed text-slate">{field.help}</p>
        </div>
        <span id={`${id}-count`} className={cn("shrink-0 text-xs tabular-nums", length > max ? "font-semibold text-[#b42318]" : "text-slate")}>
          {length} of {max}
        </span>
      </div>
      <Input
        id={id}
        value={value}
        rows={field.multiline ? 3 : undefined}
        placeholder={placeholder}
        aria-describedby={`${id}-count ${id}-note`}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, field.multiline ? "resize-y py-2.5 leading-relaxed" : "h-10")}
      />
      {length > max && <p id={`${id}-note`} className="mt-1.5 text-xs text-[#b42318]">Google will probably cut the end off.</p>}
    </div>
  )
}

function CardTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div>
      <h2 className="font-heading text-[1.0625rem] font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 text-sm leading-relaxed text-slate">{description}</p>}
    </div>
  )
}

export function PageSettings({ page, others, builtIn, host, intro, photo, schema }: Props) {
  const router = useRouter()
  const [value, setValue] = useState<PageInput>(() => inputOf(page))
  const [saved, setSaved] = useState(() => JSON.stringify(inputOf(page)))
  const [formKey, setFormKey] = useState(0)
  const [status, setStatus] = useState<{ kind: "saved" | "error"; message: string } | null>(null)
  const [pending, start] = useTransition()

  const draft = page.status === "draft"
  const dirty = useMemo(() => JSON.stringify(value) !== saved, [value, saved])
  const problem = pageSlugProblem(value.slug, page.key, others, builtIn)
  const set = <K extends keyof PageInput>(key: K) => (next: unknown) => {
    setValue((current) => ({ ...current, [key]: next as PageInput[K] }))
    setStatus(null)
  }

  const title = pageTitle(value)
  const description = pageDescription(value, intro)
  const shared = thumbnail(value.shareImage.src || photo.src) ?? "/opengraph-image.jpg"

  const save = useCallback(() => {
    if (pending) return
    start(async () => {
      const result = await savePage(page.key, JSON.stringify(value))
      if (!result.ok) return setStatus({ kind: "error", message: result.error })
      const next = inputOf(result.data.page)
      setValue(next)
      setSaved(JSON.stringify(next))
      setStatus({ kind: "saved", message: draft ? "Saved. The page is still a draft." : "Saved. It’s on the site now." })
      router.refresh()
    })
  }, [draft, page.key, pending, router, value])

  const unpublish = () => {
    if (!window.confirm(`Take “${page.name}” off the site? Its address stops working until you publish it again. Nothing on it is lost.`)) return
    start(async () => {
      const result = await setPagePublished(page.key, false)
      if (!result.ok) return setStatus({ kind: "error", message: result.error })
      router.push(`/admin/pages/${page.key}`)
      router.refresh()
    })
  }

  const remove = () => {
    if (!window.confirm(`Delete “${page.name}” and everything on it? This can’t be undone.`)) return
    start(async () => {
      const result = await deletePage(page.key)
      if (!result.ok) return setStatus({ kind: "error", message: result.error })
      router.push("/admin")
      router.refresh()
    })
  }

  useUnsavedGuard(dirty)

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (dirty && !problem) save()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [dirty, problem, save])

  return (
    <div className="space-y-6 pb-28" key={formKey}>
      <Card className="space-y-7 p-5 sm:p-7">
        <CardTitle title="Name and address" />
        <FieldControl field={PAGE_FIELDS.name} value={value.name} onChange={set("name")} />
        <div>
          <SlugField field={PAGE_FIELDS.slug} value={value.slug} onChange={set("slug")} host={host} problem={problem} />
          {page.previous.length > 0 && (
            <p className="mt-2 text-xs leading-relaxed text-slate">
              Still opens it: {page.previous.map((slug) => `/${slug}`).join(", ")}
            </p>
          )}
        </div>
        <FieldControl field={PAGE_FIELDS.footer} value={value.footer} onChange={set("footer")} />
      </Card>

      <Card className="space-y-7 p-5 sm:p-7">
        <CardTitle title="Google" description="How the page can look in search results. Google sometimes picks its own words from the page." />
        <div className="rounded-lg border border-ink/10 bg-white px-4 py-3.5" aria-label="Preview of the search result" role="img">
          <p className="truncate text-xs text-[#4d5156]">
            {host} › {value.slug || "…"}
          </p>
          <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">{title}</p>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#4d5156]">{description || "The first lines of the page show here."}</p>
        </div>
        <CountedField field={PAGE_FIELDS.title} value={value.title} onChange={set("title")} max={TITLE_MAX} placeholder={pageTitle({ title: "", name: value.name })} />
        <CountedField field={PAGE_FIELDS.description} value={value.description} onChange={set("description")} max={DESCRIPTION_MAX} placeholder={pageDescription({ description: "" }, intro)} />
        <FieldControl field={PAGE_FIELDS.kind} value={value.kind} onChange={set("kind")} />
        {value.kind === "service" && <FieldControl field={{ ...PAGE_FIELDS.service, placeholder: value.name }} value={value.service} onChange={set("service")} />}
        <FieldControl field={PAGE_FIELDS.noindex} value={value.noindex} onChange={set("noindex")} />
        <details className="group rounded-lg border border-ink/10">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-teal-deep">What the page tells Google behind the scenes</summary>
          <div className="border-t border-ink/10 px-4 py-4">
            <p className="text-sm leading-relaxed text-slate">
              Written for you from what’s on the page and here: what it’s about, who offers it and where, and any questions and answers. It updates when you save.
            </p>
            <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-[#f4f3ef] p-3 font-mono text-xs leading-relaxed text-ink" tabIndex={0} aria-label="Structured data">
              {schema}
            </pre>
          </div>
        </details>
      </Card>

      <Card className="space-y-7 p-5 sm:p-7">
        <CardTitle title="Shared links" description="What people see when someone sends them the page." />
        <div className="max-w-sm overflow-hidden rounded-xl border border-ink/10" aria-label="Preview of a shared link" role="img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shared} alt="" width={1200} height={630} className="aspect-[1200/630] w-full object-cover" />
          <div className="bg-[#f4f3ef] px-3.5 py-2.5">
            <p className="line-clamp-2 text-sm font-semibold text-ink">{title}</p>
            <p className="mt-0.5 truncate text-xs text-slate">{host}</p>
          </div>
        </div>
        <FieldControl field={PAGE_FIELDS.shareImage} value={value.shareImage} onChange={set("shareImage")} />
      </Card>

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <CardTitle
          title={draft ? "Delete the draft" : "Take it off the site"}
          description={draft ? "Its text and photo choices go with it. Uploaded photos stay in Photos." : "Unpublish keeps everything as a draft. Delete removes the page for good."}
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          {!draft && (
            <button type="button" onClick={unpublish} disabled={pending} className={cn(btn.base, btn.secondary)}>
              Unpublish
            </button>
          )}
          <button type="button" onClick={remove} disabled={pending} className={cn(btn.base, btn.danger)}>
            <Trash2Icon className="size-4" aria-hidden /> Delete page
          </button>
        </div>
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-white/95 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <p className="min-w-0 text-sm" role="status" aria-live="polite">
            {pending ? (
              <span className="inline-flex items-center gap-2 text-slate">
                <LoaderCircleIcon className="size-4 animate-spin" aria-hidden /> Saving…
              </span>
            ) : status?.kind === "error" ? (
              <span className="text-[#b42318]">{status.message}</span>
            ) : status && !dirty ? (
              <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-teal-deep">
                <CheckCircle2Icon className="size-4" aria-hidden /> {status.message}
                {draft && (
                  <Link href={`/admin/pages/${page.key}`} className="font-semibold underline underline-offset-2">
                    Go and publish it
                  </Link>
                )}
              </span>
            ) : dirty ? (
              <span className="font-medium text-ink">You have changes that aren’t saved</span>
            ) : (
              <span className="text-slate">No changes</span>
            )}
          </p>
          <div className="flex items-center gap-2">
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setValue(JSON.parse(saved))
                  setFormKey((k) => k + 1)
                  setStatus(null)
                }}
                disabled={pending}
                className={cn(btn.base, btn.secondary)}
              >
                Discard
              </button>
            )}
            <button type="button" onClick={save} disabled={!dirty || pending || Boolean(problem)} className={cn(btn.base, btn.primary, "min-w-28")}>
              {pending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
