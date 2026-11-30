"use client"

import { useState } from "react"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Color, TextStyle } from "@tiptap/extension-text-style"
import { BaselineIcon, BoldIcon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, Redo2Icon, Undo2Icon, UnlinkIcon } from "lucide-react"
import { PALETTE, isPaletteHex, normalizeHex } from "@/cms/palette"
import { cn } from "@/lib/utils"
import { toDoc } from "@/cms/rich"
import type { Rich } from "@/cms/types"

// Turns what someone types into a link the server accepts: a web address
// (https:// added if missing), a page on this site (/menu, #packages), an
// email or a phone number.
function toHref(input: string) {
  const v = input.trim()
  if (!v) return ""
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v) || v.startsWith("/") || v.startsWith("#")) return v
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`
  if (/^\+?[\d\s().-]{7,}$/.test(v)) return `tel:${v.replace(/[^\d+]/g, "")}`
  if (/^[\w-]+(\.[\w-]+)+/.test(v)) return `https://${v}`
  return ""
}

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md text-slate transition-colors hover:bg-[#f0eee9] hover:text-ink disabled:opacity-35",
        active && "bg-mint text-teal-deep hover:bg-mint hover:text-teal-deep",
      )}
    >
      {children}
    </button>
  )
}

export default function RichEditor({ value, onChange, id }: { value: Rich; onChange: (v: Rich) => void; id?: string }) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [href, setHref] = useState("")
  const [newTab, setNewTab] = useState(false)
  const [linkError, setLinkError] = useState("")
  const [colorOpen, setColorOpen] = useState(false)
  const [hexDraft, setHexDraft] = useState("")

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: null, target: null } },
      }),
      TextStyle,
      Color,
    ],
    content: toDoc(value),
    editorProps: {
      attributes: {
        ...(id && { id }),
        class:
          "min-h-[7rem] px-3.5 py-3 text-[0.9375rem] leading-relaxed text-ink outline-none [&_a]:font-medium [&_a]:text-teal-deep [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as Rich),
  })

  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      link: editor?.isActive("link") ?? false,
      bullet: editor?.isActive("bulletList") ?? false,
      ordered: editor?.isActive("orderedList") ?? false,
      canUndo: editor?.can().undo() ?? false,
      canRedo: editor?.can().redo() ?? false,
      empty: editor?.state.selection.empty ?? true,
      color: (editor?.getAttributes("textStyle").color as string | undefined) ?? null,
    }),
  })

  if (!editor || !state) {
    return <div className="min-h-[9.5rem] rounded-lg border border-ink/15 bg-white" />
  }

  const openLink = () => {
    const attrs = editor.getAttributes("link") as { href?: string; target?: string }
    setHref(attrs.href ?? "")
    setNewTab(attrs.target === "_blank")
    setLinkError("")
    setLinkOpen(true)
  }

  const applyLink = () => {
    const url = toHref(href)
    if (!url) {
      setLinkError("Type a web address, a page like /menu, an email or a phone number.")
      return
    }
    const chain = editor.chain().focus().extendMarkRange("link")
    if (editor.state.selection.empty && !editor.isActive("link")) {
      // Nothing selected: insert the address itself as the link text.
      chain.insertContent({ type: "text", text: href.trim(), marks: [{ type: "link", attrs: { href: url, target: newTab ? "_blank" : null } }] }).run()
    } else {
      chain.setLink({ href: url, target: newTab ? "_blank" : null }).run()
    }
    setLinkOpen(false)
  }

  return (
    <div className="overflow-hidden rounded-lg border border-ink/15 bg-white transition-[border-color,box-shadow] focus-within:border-teal focus-within:ring-3 focus-within:ring-teal/20">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-ink/10 bg-[#faf9f6] px-1.5 py-1">
        <ToolButton label="Bold" active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <BoldIcon className="size-4" />
        </ToolButton>
        <ToolButton label="Italic" active={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <ItalicIcon className="size-4" />
        </ToolButton>
        <ToolButton label="Text color" active={colorOpen || Boolean(state.color)} onClick={() => setColorOpen((v) => !v)}>
          <span className="flex flex-col items-center leading-none">
            <BaselineIcon className="size-4" />
            <span className="-mt-0.5 h-1 w-4 rounded-full" style={{ background: state.color ?? "#00101b" }} />
          </span>
        </ToolButton>
        <span className="mx-1 h-5 w-px bg-ink/10" aria-hidden />
        <ToolButton label={state.link ? "Edit link" : "Add a link"} active={state.link || linkOpen} onClick={openLink}>
          <LinkIcon className="size-4" />
        </ToolButton>
        {state.link && (
          <ToolButton label="Remove link" onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}>
            <UnlinkIcon className="size-4" />
          </ToolButton>
        )}
        <span className="mx-1 h-5 w-px bg-ink/10" aria-hidden />
        <ToolButton label="Bulleted list" active={state.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <ListIcon className="size-4" />
        </ToolButton>
        <ToolButton label="Numbered list" active={state.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrderedIcon className="size-4" />
        </ToolButton>
        <span className="ml-auto flex items-center gap-0.5">
          <ToolButton label="Undo" disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()}>
            <Undo2Icon className="size-4" />
          </ToolButton>
          <ToolButton label="Redo" disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()}>
            <Redo2Icon className="size-4" />
          </ToolButton>
        </span>
      </div>

      {colorOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink/10 bg-white px-3 py-2.5">
          <span className="mr-1 text-xs font-medium text-slate">Text color</span>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              editor.chain().focus().unsetColor().run()
              setColorOpen(false)
            }}
            className={cn(
              "h-7 rounded-md border px-2 text-xs font-medium",
              !state.color ? "border-teal bg-mint text-teal-deep" : "border-ink/15 text-slate hover:bg-[#f0eee9]",
            )}
          >
            Default
          </button>
          {PALETTE.map((c) => (
            <button
              key={c.key}
              type="button"
              title={c.label}
              aria-label={c.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                editor.chain().focus().setColor(c.hex).run()
                setColorOpen(false)
              }}
              className={cn(
                "size-7 rounded-full border-2 transition-transform hover:scale-110",
                state.color === c.hex ? "border-ink ring-2 ring-teal/40" : "border-ink/15",
              )}
              style={{ background: c.hex }}
            />
          ))}
          {/* Any other color: the computer's color picker, or a hex code. */}
          <span className="mx-1 h-5 w-px bg-ink/10" aria-hidden />
          <label
            title="Any color"
            className={cn(
              "relative flex size-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 transition-transform hover:scale-110",
              state.color && !isPaletteHex(state.color) ? "border-ink ring-2 ring-teal/40" : "border-ink/15",
            )}
            style={{
              background:
                state.color && !isPaletteHex(state.color)
                  ? state.color
                  : "conic-gradient(#e5484d, #f5a524, #f2d13b, #6cbf6a, #2f6fd6, #8b5cf6, #e5484d)",
            }}
          >
            <input
              type="color"
              aria-label="Any color"
              value={state.color && !isPaletteHex(state.color) ? state.color : "#e85d75"}
              onChange={(e) => editor.chain().setColor(e.target.value).run()}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
          <input
            value={hexDraft}
            onChange={(e) => setHexDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return
              e.preventDefault()
              const hex = normalizeHex(hexDraft)
              if (hex) {
                editor.chain().focus().setColor(hex).run()
                setHexDraft("")
              }
            }}
            placeholder="#hex"
            aria-label="Color code"
            className="h-7 w-20 rounded-md border border-ink/15 px-2 font-mono text-xs outline-none focus:border-teal"
          />
          {state.empty && <span className="text-xs text-slate/80">Select words first.</span>}
        </div>
      )}

      {linkOpen && (
        <div className="border-b border-ink/10 bg-white px-3 py-3">
          <label className="block text-xs font-medium text-slate" htmlFor={`${id}-link`}>
            Link to
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id={`${id}-link`}
              autoFocus
              value={href}
              onChange={(e) => {
                setHref(e.target.value)
                setLinkError("")
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  applyLink()
                }
                if (e.key === "Escape") setLinkOpen(false)
              }}
              placeholder="wakeck.com, /menu, hello@wakeck.com …"
              className="h-9 min-w-0 flex-1 rounded-md border border-ink/15 px-3 text-sm outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
            />
            <div className="flex gap-2">
              <button type="button" onClick={applyLink} className="h-9 rounded-md bg-teal-deep px-3.5 text-sm font-semibold text-white hover:bg-[#08574e]">
                Apply
              </button>
              <button type="button" onClick={() => setLinkOpen(false)} className="h-9 rounded-md px-3 text-sm font-medium text-slate hover:bg-[#f0eee9]">
                Cancel
              </button>
            </div>
          </div>
          <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate">
            <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} className="size-3.5 accent-teal-deep" />
            Open in a new tab
          </label>
          {linkError && <p className="mt-1.5 text-xs text-[#b42318]">{linkError}</p>}
          {state.empty && !state.link && !linkError && (
            <p className="mt-1.5 text-xs text-slate/80">Tip: select words first to turn them into the link.</p>
          )}
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  )
}
