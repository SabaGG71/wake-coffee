// Renders rich text saved in the editor (Tiptap JSON) or a plain string from
// the defaults. Only the node types the server keeps (see normalize.ts) are
// drawn, so nothing else can reach the page.
import type { ReactNode } from "react"
import type { Rich, RichDoc, RichNode } from "@/cms/types"

export function toDoc(value: Rich | undefined | null): RichDoc {
  if (value && typeof value === "object") return value
  const paragraphs = String(value ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
  return {
    type: "doc",
    content: paragraphs.map((p) => ({
      type: "paragraph",
      content: p.split("\n").flatMap((line, i): RichNode[] =>
        i === 0 ? [{ type: "text", text: line }] : [{ type: "hardBreak" }, { type: "text", text: line }],
      ),
    })),
  }
}

export function richToText(value: Rich | undefined | null): string {
  const walk = (nodes: RichNode[] = []): string =>
    nodes
      .map((n) => (n.type === "text" ? n.text ?? "" : n.type === "hardBreak" ? " " : walk(n.content) + " "))
      .join("")
  return walk(toDoc(value).content).replace(/\s+/g, " ").trim()
}

export const isEmptyRich = (value: Rich | undefined | null) => richToText(value) === ""

function inline(node: RichNode, key: number): ReactNode {
  if (node.type === "hardBreak") return <br key={key} />
  if (node.type !== "text") return null
  let out: ReactNode = node.text
  const color = node.marks?.find((m) => m.type === "textStyle")?.attrs.color
  if (color) out = <span style={{ color }}>{out}</span>
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") out = <strong className={color ? "font-semibold" : "font-semibold text-ink"}>{out}</strong>
    if (mark.type === "italic") out = <em>{out}</em>
    if (mark.type === "link") {
      const external = mark.attrs.target === "_blank"
      out = (
        <a
          href={mark.attrs.href}
          className="font-semibold text-teal-deep underline decoration-seafoam decoration-2 underline-offset-4 hover:decoration-current"
          {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        >
          {out}
        </a>
      )
    }
  }
  return <span key={key}>{out}</span>
}

function block(node: RichNode, key: number): ReactNode {
  const children = node.content ?? []
  switch (node.type) {
    case "paragraph":
      return children.length ? <p key={key}>{children.map(inline)}</p> : null
    case "bulletList":
      return (
        <ul key={key} className="list-disc space-y-1.5 pl-5 marker:text-teal">
          {children.map(block)}
        </ul>
      )
    case "orderedList":
      return (
        <ol key={key} className="list-decimal space-y-1.5 pl-5 marker:text-teal">
          {children.map(block)}
        </ol>
      )
    case "listItem":
      // A list item holds paragraphs; draw their text without extra spacing.
      return (
        <li key={key}>
          {children.map((child, i) =>
            child.type === "paragraph" ? <span key={i}>{(child.content ?? []).map(inline)}</span> : block(child, i),
          )}
        </li>
      )
    default:
      return null
  }
}

// `className` styles the wrapper (text size, color, spacing between paragraphs).
export function RichText({ value, className, edit }: { value: Rich | undefined | null; className?: string; edit?: string }) {
  return (
    <div className={className} data-cms={edit}>
      {toDoc(value).content.map(block)}
    </div>
  )
}
