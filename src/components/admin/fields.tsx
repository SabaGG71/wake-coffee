"use client"

import dynamic from "next/dynamic"
import { createContext, useCallback, useContext, useId, useMemo, useRef, useState, type ClipboardEvent } from "react"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, ImageIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { cn } from "@/lib/utils"
import { photoAt, thumbnail } from "@/lib/assets"
import { hasSample } from "@/cms/blocks"
import { applies } from "@/cms/look"
import { richToText } from "@/cms/rich"
import { DEFAULT_LINK, NO_LINK, linkOptions } from "@/cms/links"
import { MAX_LINES, linesOf, notesOn, tooMuch } from "@/cms/own-code"
import { normalizeHex } from "@/cms/palette"
import { slugify } from "@/cms/paths"
import { BACKGROUNDS, backgroundHex, isBackground, isDark } from "@/cms/surface"
import type { Field, ImageValue, Rich, Row, TableValue } from "@/cms/types"
import { moveWithArrows } from "@/components/admin/arrows"
import { Miniature } from "@/components/admin/miniature"
import { PhotoPicker, type Picked } from "@/components/admin/photo-picker"
import { btn } from "@/components/admin/ui"

const RichEditor = dynamic(() => import("@/components/admin/rich-editor"), {
  ssr: false,
  loading: () => <div className="min-h-[9.5rem] rounded-lg motion-safe:animate-pulse border border-ink/15 bg-white" />,
})

export const inputClass =
  "w-full rounded-lg border border-ink/15 bg-white px-3.5 text-[0.9375rem] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-slate/45 focus:border-teal focus:ring-3 focus:ring-teal/20"

type Value = unknown
type OnChange = (value: Value) => void

// An empty value for a new list item.
export function emptyValue(field: Field): Value {
  switch (field.type) {
    case "text":
    case "slug":
    case "rich":
    case "code":
      return ""
    case "image":
      return { src: "", alt: "" }
    case "link":
      return field.optional ? NO_LINK : DEFAULT_LINK
    case "background":
      return field.own
    case "group":
      return Object.fromEntries(field.fields.map((f) => [f.key, emptyValue(f)]))
    case "select":
      return field.options[0]?.value ?? ""
    case "toggle":
      return false
    case "colors":
      return []
    case "list":
      return []
    case "table":
      return { columns: [], rows: [] }
  }
}

export function Label({ htmlFor, field }: { htmlFor?: string; field: Pick<Field, "label" | "help"> }) {
  return (
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {field.label}
      </label>
      {field.help && <p className="mt-0.5 text-xs leading-relaxed text-slate">{field.help}</p>}
    </div>
  )
}

// ---- Text ------------------------------------------------------------------
function TextField({ field, value, onChange }: { field: Extract<Field, { type: "text" }>; value: string; onChange: OnChange }) {
  const id = useId()
  return (
    <div>
      <Label htmlFor={id} field={field} />
      {field.multiline ? (
        <textarea
          id={id}
          value={value}
          rows={Math.min(8, Math.max(2, Math.ceil((value?.length ?? 0) / 70)))}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, "resize-y py-2.5 leading-relaxed")}
        />
      ) : (
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={cn(inputClass, "h-10")} />
      )}
    </div>
  )
}

// ---- Page address ------------------------------------------------------------
// Typed the way it will read in the browser: lowercase, dashes for spaces.
// `host` shows the site's name before it, `problem` why it can't be used.
export function SlugField({ field, value, onChange, host, problem }: { field: Field; value: string; onChange: (value: string) => void; host?: string; problem?: string | null }) {
  const id = useId()
  const live = (v: string) =>
    v
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
  return (
    <div>
      <Label htmlFor={id} field={field} />
      <div
        className={cn(
          "flex h-10 overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow] focus-within:border-teal focus-within:ring-3 focus-within:ring-teal/20",
          problem ? "border-[#b42318]" : "border-ink/15",
        )}
      >
        <span className="flex max-w-[45%] items-center border-r border-ink/10 bg-[#faf9f6] px-3 font-mono text-sm text-slate" aria-hidden>
          <span className="truncate">{host}/</span>
        </span>
        <input
          id={id}
          value={value}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          onChange={(e) => onChange(live(e.target.value))}
          onBlur={(e) => onChange(slugify(e.target.value))}
          className="min-w-0 flex-1 px-3 font-mono text-sm text-ink outline-none"
        />
      </div>
      {problem && (
        <p id={`${id}-problem`} className="mt-1.5 text-sm text-[#b42318]" role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}

// ---- Where a button goes -----------------------------------------------------
// The choices depend on the page the section is on, so the screen provides them.
export const LinkOptions = createContext(linkOptions([], "home"))

function LinkField({ field, value, onChange }: { field: Extract<Field, { type: "link" }>; value: string; onChange: OnChange }) {
  const id = useId()
  const none = field.optional ? [{ value: NO_LINK, label: "Nothing" }] : []
  const options = [...none, ...useContext(LinkOptions)]
  return (
    <div>
      <Label htmlFor={id} field={field} />
      <select
        id={id}
        value={options.some((o) => o.value === value) ? value : field.optional ? NO_LINK : DEFAULT_LINK}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, "h-10")}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

// ---- Rich text -------------------------------------------------------------
function RichField({ field, value, onChange }: { field: Field; value: Rich; onChange: OnChange }) {
  const id = useId()
  return (
    <div>
      <Label htmlFor={id} field={field} />
      <RichEditor id={id} value={value} onChange={onChange} />
    </div>
  )
}

// ---- HTML and CSS -----------------------------------------------------------
function CodeField({ field, value, onChange }: { field: Extract<Field, { type: "code" }>; value: string; onChange: OnChange }) {
  const id = useId()
  const [picking, setPicking] = useState(false)
  const [refused, setRefused] = useState("")
  const input = useRef<HTMLTextAreaElement>(null)
  const close = useCallback(() => setPicking(false), [])
  const notes = useMemo(() => notesOn(value).join(" "), [value])

  const fits = (code: string) => {
    const problem = tooMuch(code)
    setRefused(problem && `Nothing was added. ${problem}`)
    return !problem
  }
  const change = (code: string) => {
    if (fits(code)) onChange(code)
  }

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const box = event.currentTarget
    const pasted = event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n")
    // The example goes as a whole, wherever the cursor is in it.
    if (hasSample(value) && /<[a-z]|\{/i.test(pasted)) box.select()
    // Too much is turned down before the browser puts it in, which takes it seconds.
    if (!fits(value.slice(0, box.selectionStart) + pasted + value.slice(box.selectionEnd))) event.preventDefault()
  }

  // Where the cursor was, or at the end.
  const addPhoto = ({ src, alt }: Picked) => {
    const at = input.current!.selectionEnd
    const quote = (text = "") => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
    change(`${value.slice(0, at)}<img src="${photoAt(src, 1200)}" alt="${quote(alt)}">${value.slice(at)}`)
    setPicking(false)
  }

  return (
    <div>
      <Label htmlFor={id} field={field} />
      <textarea
        ref={input}
        id={id}
        value={value}
        rows={20}
        wrap="off"
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        onPaste={onPaste}
        onChange={(e) => change(e.target.value)}
        className={cn(inputClass, "resize-y overflow-auto py-2.5 font-mono text-[0.8125rem] leading-relaxed")}
      />
      <p aria-live="polite" className={cn("text-xs leading-relaxed not-empty:mt-1.5", refused ? "text-[#b42318]" : "text-[#93370d]")}>
        {refused || notes}
      </p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <button type="button" onClick={() => setPicking(true)} className={cn(btn.base, btn.quiet, "h-9 px-2.5")}>
          <ImageIcon className="size-4" aria-hidden /> Add a photo
        </button>
        <p className="text-xs text-slate">
          {linesOf(value).toLocaleString("en-US")} of {MAX_LINES.toLocaleString("en-US")} lines
        </p>
      </div>
      <PhotoPicker open={picking} current="" onClose={close} onPick={addPhoto} />
    </div>
  )
}

// ---- Photo -----------------------------------------------------------------
// What stays in view where the photo is cropped: nine places, "x y" in percent.
const PLACES = [
  ["0 0", "Top left"],
  ["50 0", "Top"],
  ["100 0", "Top right"],
  ["0 50", "Left"],
  ["", "Middle"],
  ["100 50", "Right"],
  ["0 100", "Bottom left"],
  ["50 100", "Bottom"],
  ["100 100", "Bottom right"],
]

// The one to show as chosen: a ready section can sit anywhere between them.
const spot = (focus: string) => (focus || "50 50").split(" ").map(Number)
function nearest(focus: string) {
  const [x, y] = spot(focus)
  const away = (place: string) => Math.hypot(spot(place)[0] - x, spot(place)[1] - y)
  return PLACES.map(([place]) => place).reduce((best, place) => (away(place) < away(best) ? place : best))
}

function KeepInView({ value, onChange }: { value: string; onChange: (focus: string) => void }) {
  const chosen = nearest(value)
  return (
    <div className="flex items-center gap-3">
      <div className="grid shrink-0 grid-cols-3 overflow-hidden rounded-md border border-ink/15 bg-white" role="radiogroup" aria-label="Keep in view" onKeyDown={moveWithArrows}>
        {PLACES.map(([place, label]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={chosen === place}
            tabIndex={chosen === place ? 0 : -1}
            aria-label={label}
            title={label}
            onClick={() => onChange(place)}
            className="group flex size-6 items-center justify-center outline-none focus-visible:bg-mint"
          >
            <span className={cn("size-1.5 rounded-full transition-[background-color,scale]", chosen === place ? "scale-150 bg-teal-deep" : "bg-ink/20 group-hover:bg-teal")} />
          </button>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-slate">
        <span className="font-medium text-ink">Keep in view.</span> Which part shows where the photo is cropped.
      </p>
    </div>
  )
}

function ImageField({ field, value, onChange }: { field: Field; value: ImageValue; onChange: OnChange }) {
  const [open, setOpen] = useState(false)
  const altId = useId()
  const v = value ?? { src: "", alt: "" }
  const src = v.src ? thumbnail(v.src) : null
  const close = useCallback(() => setOpen(false), [])

  return (
    <div>
      <Label field={field} />
      <div className="flex flex-col gap-4 rounded-lg border border-ink/10 bg-[#faf9f6] p-3 sm:flex-row sm:items-start">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md border border-ink/10 bg-[#f0eee9] sm:w-44"
          aria-label="Change the photo"
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              className="size-full object-cover"
              style={v.focus ? { objectPosition: v.focus.replace(/\d+/g, "$&%") } : undefined}
            />
          ) : (
            <span className="flex size-full flex-col items-center justify-center gap-1.5 text-xs text-slate">
              <ImageIcon className="size-6" aria-hidden />
              No photo
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-ink/45 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
            Change
          </span>
        </button>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <label htmlFor={altId} className="block text-xs font-medium text-slate">
              What the photo shows
            </label>
            <textarea
              id={altId}
              rows={2}
              value={v.alt}
              onChange={(e) => onChange({ ...v, alt: e.target.value })}
              placeholder="For example: the Tap Truck pouring draft lattes at a wedding"
              className={cn(inputClass, "mt-1 resize-none py-2 text-sm leading-relaxed")}
            />
            <p className="mt-1 text-xs text-slate/80">Read by Google and by people who can’t see the photo.</p>
          </div>
          {v.src && <KeepInView value={v.focus ?? ""} onChange={(focus) => onChange({ src: v.src, alt: v.alt, ...(focus && { focus }) })} />}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setOpen(true)} className={cn(btn.base, btn.secondary, "h-9")}>
              {v.src ? "Change photo" : "Choose a photo"}
            </button>
            {v.src && (
              <button type="button" onClick={() => onChange({ src: "", alt: "" })} className={cn(btn.base, btn.danger, "h-9")}>
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
      <PhotoPicker
        open={open}
        current={v.src}
        onClose={close}
        onPick={(p: Picked) => {
          onChange({ src: p.src, alt: v.alt || p.alt || "" })
          setOpen(false)
        }}
      />
    </div>
  )
}

// ---- Choice ----------------------------------------------------------------
function SelectField({ field, value, onChange }: { field: Extract<Field, { type: "select" }>; value: string; onChange: OnChange }) {
  return (
    <div>
      <Label field={field} />
      <div className="inline-flex flex-wrap rounded-lg bg-[#f0eee9] p-1" role="radiogroup" aria-label={field.label} onKeyDown={moveWithArrows}>
        {field.options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            tabIndex={value === o.value ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
              value === o.value ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---- The ready designs of a section, by picture --------------------------------
// The screen says how to draw the section with a change to it. Without that,
// the names alone.
export const SectionPicture = createContext<((change: Row) => React.ReactNode) | null>(null)

function DesignField({ field, value, onChange }: { field: Extract<Field, { type: "select" }>; value: string; onChange: OnChange }) {
  const picture = useContext(SectionPicture)
  if (!picture) return <SelectField field={field} value={value} onChange={onChange} />
  return (
    <div>
      <Label field={field} />
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={field.label} onKeyDown={moveWithArrows}>
        {field.options.map((o) => {
          const chosen = value === o.value
          return (
            <div key={o.value} className="group relative">
              <div className={cn("relative h-24 overflow-hidden rounded-lg ring-1 transition-shadow", chosen ? "ring-3 ring-teal-deep" : "ring-ink/15 group-hover:ring-2 group-hover:ring-teal/60")}>
                <Miniature>{picture({ [field.key]: o.value })}</Miniature>
              </div>
              <p className={cn("mt-1.5 flex items-center gap-1 text-[0.8125rem] leading-tight font-medium", chosen ? "text-teal-deep" : "text-slate")} aria-hidden>
                {chosen && <CheckIcon className="size-3.5 shrink-0" />}
                {o.label}
              </p>
              <button
                type="button"
                role="radio"
                aria-checked={chosen}
                tabIndex={chosen ? 0 : -1}
                aria-label={o.label}
                onClick={() => onChange(o.value)}
                className="absolute inset-0 rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---- Background ----------------------------------------------------------------
// A color of the site, or any other. The text on it follows (src/cms/surface.ts).
function BackgroundField({ field, value, onChange }: { field: Extract<Field, { type: "background" }>; value: string; onChange: OnChange }) {
  const [typed, setTyped] = useState<string | null>(null)
  const custom = !isBackground(value)
  const hex = backgroundHex(value) ?? "#fbf9f5"
  const name = BACKGROUNDS.find((b) => b.key === value)?.label ?? hex
  return (
    <div>
      <Label field={field} />
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={field.label} onKeyDown={moveWithArrows}>
        {BACKGROUNDS.map((b, i) => (
          <button
            key={b.key}
            type="button"
            role="radio"
            aria-checked={value === b.key}
            tabIndex={value === b.key || (custom && !i) ? 0 : -1}
            aria-label={b.label}
            title={b.key === field.own ? `${b.label}, as it comes` : b.label}
            onClick={() => onChange(b.key)}
            className={cn(
              "flex size-7 items-center justify-center rounded-full border border-ink/20 transition-transform outline-none hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal",
              value === b.key && "ring-2 ring-teal-deep ring-offset-2",
            )}
            style={{ backgroundColor: b.hex }}
          >
            {value === b.key && <CheckIcon className={cn("size-4", isDark(b.hex) ? "text-white" : "text-[#00101b]")} aria-hidden />}
          </button>
        ))}
        <label
          title="Any color"
          className={cn("relative size-7 cursor-pointer overflow-hidden rounded-full border border-ink/20 transition-transform focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal hover:scale-110", custom && "ring-2 ring-teal-deep ring-offset-2")}
          style={{ background: custom ? hex : "conic-gradient(#e5484d, #f5a524, #f2d13b, #6cbf6a, #2f6fd6, #8b5cf6, #e5484d)" }}
        >
          <input type="color" value={hex} onChange={(e) => onChange(e.target.value)} aria-label="Any color" className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
      </div>
      <div className="mt-2.5 flex items-center gap-2 text-xs text-slate">
        <input
          value={typed ?? (custom ? hex : "")}
          placeholder="#hex"
          maxLength={9}
          spellCheck={false}
          aria-label="Color code"
          onChange={(e) => {
            setTyped(e.target.value)
            const code = e.target.value.replace("#", "").length === 6 ? normalizeHex(e.target.value) : null
            if (code) onChange(code)
          }}
          onBlur={() => {
            const code = typed ? normalizeHex(typed) : null
            if (code) onChange(code)
            setTyped(null)
          }}
          className={cn(inputClass, "h-8 w-24 px-2.5 font-mono text-xs")}
        />
        <span>{custom ? "Your own color" : name}. The text on it changes to stay readable.</span>
      </div>
    </div>
  )
}

// ---- A part with fields of its own ----------------------------------------------
function GroupField({ field, value, onChange }: { field: Extract<Field, { type: "group" }>; value: Row; onChange: OnChange }) {
  return (
    <fieldset className="space-y-5 rounded-xl border border-ink/10 bg-[#faf9f6] p-4">
      <legend className="-ml-1 px-1 text-sm font-semibold text-ink">{field.label}</legend>
      {field.fields
        .filter((f) => applies(f, value))
        .map((f) => (
          <FieldControl key={f.key} field={f} value={value[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
        ))}
    </fieldset>
  )
}

// ---- On / off --------------------------------------------------------------
function ToggleField({ field, value, onChange }: { field: Field; value: boolean; onChange: OnChange }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-6 rounded-lg border border-ink/10 bg-[#faf9f6] px-4 py-3">
      <div>
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {field.label}
        </label>
        {field.help && <p className="mt-0.5 text-xs leading-relaxed text-slate">{field.help}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={Boolean(value)}
        onClick={() => onChange(!value)}
        className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors", value ? "bg-teal-deep" : "bg-ink/20")}
      >
        <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform", value && "translate-x-5")} />
      </button>
    </div>
  )
}

// ---- Colors ----------------------------------------------------------------
function ColorsField({ field, value, onChange }: { field: Extract<Field, { type: "colors" }>; value: string[]; onChange: OnChange }) {
  const colors = value ?? []
  return (
    <div>
      <Label field={field} />
      <div className="flex flex-wrap items-center gap-2">
        {colors.map((c, i) => (
          <span key={i} className="flex items-center gap-1 rounded-lg border border-ink/10 bg-white py-1 pr-1 pl-1.5">
            <input
              type="color"
              value={c}
              onChange={(e) => onChange(colors.map((x, j) => (j === i ? e.target.value : x)))}
              className="size-7 cursor-pointer rounded border-0 bg-transparent p-0"
              aria-label={`Color ${i + 1}`}
            />
            <button
              type="button"
              onClick={() => onChange(colors.filter((_, j) => j !== i))}
              className="inline-flex size-6 items-center justify-center rounded text-slate hover:bg-[#fef3f2] hover:text-[#b42318]"
              aria-label={`Remove color ${i + 1}`}
            >
              <Trash2Icon className="size-3.5" />
            </button>
          </span>
        ))}
        {colors.length < field.max && (
          <button type="button" onClick={() => onChange([...colors, "#21857a"])} className={cn(btn.base, btn.quiet, "h-9")}>
            <PlusIcon className="size-4" aria-hidden /> Add a color
          </button>
        )}
      </div>
    </div>
  )
}

// ---- Comparison table ------------------------------------------------------
const CELL_OPTIONS = [
  { value: "yes", label: "✓" },
  { value: "", label: "Blank" },
  { value: "dots:1", label: "●○○" },
  { value: "dots:2", label: "●●○" },
  { value: "dots:3", label: "●●●" },
]

function CellInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const preset = CELL_OPTIONS.some((o) => o.value === value)
  const [custom, setCustom] = useState(!preset)
  return (
    <div className="flex flex-col gap-1">
      <select
        aria-label={label}
        value={custom ? "__text" : value}
        onChange={(e) => {
          if (e.target.value === "__text") {
            setCustom(true)
            onChange(value && !preset ? value : "")
          } else {
            setCustom(false)
            onChange(e.target.value)
          }
        }}
        className="h-9 w-full rounded-md border border-ink/15 bg-white px-2 text-sm outline-none focus:border-teal"
      >
        {CELL_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        <option value="__text">Text…</option>
      </select>
      {custom && (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="For example: Drip Only"
          className="h-9 w-full rounded-md border border-ink/15 bg-white px-2 text-sm outline-none focus:border-teal"
          aria-label={`${label}, text`}
        />
      )}
    </div>
  )
}

function TableField({ field, value, onChange }: { field: Field; value: TableValue; onChange: OnChange }) {
  const t = value ?? { columns: [], rows: [] }
  const set = (next: Partial<TableValue>) => onChange({ ...t, ...next })
  const setCell = (r: number, c: number, v: string) =>
    set({ rows: t.rows.map((row, i) => (i === r ? { ...row, cells: t.columns.map((_, j) => (j === c ? v : row.cells[j] ?? "")) } : row)) })

  return (
    <div>
      <Label field={field} />
      <div className="overflow-x-auto rounded-lg border border-ink/10">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead className="bg-[#faf9f6]">
            <tr>
              <th className="w-48 border-b border-ink/10 p-2 text-left text-xs font-medium text-slate">Row</th>
              {t.columns.map((col, c) => (
                <th key={c} className="border-b border-l border-ink/10 p-2">
                  <div className="flex items-center gap-1">
                    <input
                      value={col}
                      onChange={(e) => set({ columns: t.columns.map((x, j) => (j === c ? e.target.value : x)) })}
                      className="h-9 w-full min-w-0 rounded-md border border-ink/15 bg-white px-2 text-sm font-semibold outline-none focus:border-teal"
                      aria-label={`Column ${c + 1} heading`}
                    />
                    <button
                      type="button"
                      onClick={() => set({ columns: t.columns.filter((_, j) => j !== c), rows: t.rows.map((row) => ({ ...row, cells: row.cells.filter((_, j) => j !== c) })) })}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded text-slate hover:bg-[#fef3f2] hover:text-[#b42318]"
                      aria-label={`Remove column ${c + 1}`}
                    >
                      <Trash2Icon className="size-3.5" />
                    </button>
                  </div>
                </th>
              ))}
              <th className="w-10 border-b border-l border-ink/10 p-2" />
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row, r) => (
              <tr key={r}>
                <td className="border-b border-ink/10 p-2 align-top">
                  <input
                    value={row.label}
                    onChange={(e) => set({ rows: t.rows.map((x, i) => (i === r ? { ...x, label: e.target.value } : x)) })}
                    className="h-9 w-full rounded-md border border-ink/15 bg-white px-2 text-sm outline-none focus:border-teal"
                    aria-label={`Row ${r + 1} label`}
                  />
                </td>
                {t.columns.map((col, c) => (
                  <td key={c} className="border-b border-l border-ink/10 p-2 align-top">
                    <CellInput value={row.cells[c] ?? ""} onChange={(v) => setCell(r, c, v)} label={`${row.label || `Row ${r + 1}`}, ${col || `column ${c + 1}`}`} />
                  </td>
                ))}
                <td className="border-b border-l border-ink/10 p-2 text-center align-top">
                  <button
                    type="button"
                    onClick={() => set({ rows: t.rows.filter((_, i) => i !== r) })}
                    className="inline-flex size-9 items-center justify-center rounded text-slate hover:bg-[#fef3f2] hover:text-[#b42318]"
                    aria-label={`Remove row ${r + 1}`}
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => set({ rows: [...t.rows, { label: "", cells: t.columns.map(() => "") }] })} className={cn(btn.base, btn.quiet, "h-9")}>
          <PlusIcon className="size-4" aria-hidden /> Add a row
        </button>
        {t.columns.length < 6 && (
          <button type="button" onClick={() => set({ columns: [...t.columns, ""], rows: t.rows.map((row) => ({ ...row, cells: [...row.cells, ""] })) })} className={cn(btn.base, btn.quiet, "h-9")}>
            <PlusIcon className="size-4" aria-hidden /> Add a column
          </button>
        )}
      </div>
    </div>
  )
}

// ---- Lists -----------------------------------------------------------------
function itemTitle(field: Extract<Field, { type: "list" }>, item: Record<string, unknown>, index: number) {
  const raw = field.titleKey ? item[field.titleKey] : undefined
  const fromImage = (item.image as ImageValue | undefined)?.alt
  const text = typeof raw === "string" ? raw : raw ? richToText(raw as Rich) : fromImage
  return text?.trim() || `${field.itemName[0].toUpperCase()}${field.itemName.slice(1)} ${index + 1}`
}

function ListField({ field, value, onChange }: { field: Extract<Field, { type: "list" }>; value: Record<string, unknown>[]; onChange: OnChange }) {
  const items = value ?? []
  const single = field.item.length === 1 && field.item[0].type === "text"
  const [open, setOpen] = useState<number | null>(null)
  const full = field.max !== undefined && items.length >= field.max

  const update = (i: number, next: Record<string, unknown>) => onChange(items.map((x, j) => (j === i ? next : x)))
  const move = (i: number, to: number) => {
    if (to < 0 || to >= items.length) return
    const next = [...items]
    const [moved] = next.splice(i, 1)
    next.splice(to, 0, moved)
    onChange(next)
    if (open === i) setOpen(to)
  }
  const remove = (i: number) => {
    const name = itemTitle(field, items[i], i)
    if (!window.confirm(`Remove “${name}”?`)) return
    onChange(items.filter((_, j) => j !== i))
    setOpen(null)
  }
  const add = () => {
    onChange([...items, Object.fromEntries(field.item.map((f) => [f.key, emptyValue(f)]))])
    setOpen(items.length)
  }

  const controls = (i: number) => (
    <span className="flex shrink-0 items-center gap-0.5">
      <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#f0eee9] disabled:opacity-30" aria-label="Move up">
        <ArrowUpIcon className="size-4" />
      </button>
      <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#f0eee9] disabled:opacity-30" aria-label="Move down">
        <ArrowDownIcon className="size-4" />
      </button>
      <button type="button" onClick={() => remove(i)} className="inline-flex size-8 items-center justify-center rounded-md text-slate hover:bg-[#fef3f2] hover:text-[#b42318]" aria-label="Remove">
        <Trash2Icon className="size-4" />
      </button>
    </span>
  )

  return (
    <div>
      <Label field={field} />
      {single ? (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                value={String(item[field.item[0].key] ?? "")}
                onChange={(e) => update(i, { ...item, [field.item[0].key]: e.target.value })}
                className={cn(inputClass, "h-10")}
                aria-label={`${field.itemName} ${i + 1}`}
              />
              {controls(i)}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className={cn("rounded-lg border bg-white", open === i ? "border-teal/40 shadow-[0_2px_10px_-4px_rgba(0,16,27,0.12)]" : "border-ink/10")}>
              <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
                <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 text-left" aria-expanded={open === i}>
                  <ChevronDownIcon className={cn("size-4 shrink-0 text-slate transition-transform", open !== i && "-rotate-90")} aria-hidden />
                  <span className="truncate text-[0.9375rem] font-medium text-ink">{itemTitle(field, item, i)}</span>
                </button>
                {controls(i)}
              </div>
              {open === i && (
                <div className="space-y-5 border-t border-ink/10 px-4 py-5">
                  {field.item.map((f) => (
                    <FieldControl key={f.key} field={f} value={item[f.key]} onChange={(v) => update(i, { ...item, [f.key]: v })} />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {!items.length && <p className="rounded-lg border border-dashed border-ink/15 px-4 py-5 text-center text-sm text-slate">Nothing here yet.</p>}
      {!full && (
        <button type="button" onClick={add} className={cn(btn.base, btn.quiet, "mt-2 h-9")}>
          <PlusIcon className="size-4" aria-hidden /> Add a {field.itemName}
        </button>
      )}
    </div>
  )
}

// ---- One field, any type ---------------------------------------------------
export function FieldControl({ field, value, onChange }: { field: Field; value: Value; onChange: OnChange }) {
  switch (field.type) {
    case "text":
      return <TextField field={field} value={String(value ?? "")} onChange={onChange} />
    case "slug":
      return <SlugField field={field} value={String(value ?? "")} onChange={onChange} />
    case "link":
      return <LinkField field={field} value={String(value ?? "")} onChange={onChange} />
    case "rich":
      return <RichField field={field} value={(value as Rich) ?? ""} onChange={onChange} />
    case "code":
      return <CodeField field={field} value={String(value ?? "")} onChange={onChange} />
    case "image":
      return <ImageField field={field} value={value as ImageValue} onChange={onChange} />
    case "select":
      return field.pictures ? (
        <DesignField field={field} value={String(value ?? "")} onChange={onChange} />
      ) : (
        <SelectField field={field} value={String(value ?? "")} onChange={onChange} />
      )
    case "background":
      return <BackgroundField field={field} value={String(value || field.own)} onChange={onChange} />
    case "group":
      return <GroupField field={field} value={(value as Row) ?? {}} onChange={onChange} />
    case "toggle":
      return <ToggleField field={field} value={Boolean(value)} onChange={onChange} />
    case "colors":
      return <ColorsField field={field} value={(value as string[]) ?? []} onChange={onChange} />
    case "list":
      return <ListField field={field} value={(value as Record<string, unknown>[]) ?? []} onChange={onChange} />
    case "table":
      return <TableField field={field} value={value as TableValue} onChange={onChange} />
  }
}
