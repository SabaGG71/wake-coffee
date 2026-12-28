// A section from the client's own HTML and CSS (src/components/blocks/own-code.tsx).
// It's kept as typed and cleaned every time it's drawn, the same way on the site
// and in the editor: nothing in it can run code, tags left open are closed, and
// its CSS reaches only the section itself.
import type { AnyNode, Container } from "postcss"
import safeParse from "postcss-safe-parser"
import sanitizeHtml from "sanitize-html"
import { sortCode } from "@/cms/sort-code"

// The most one section takes: every visitor downloads it with the page.
export const MAX_LINES = 10_000
const MAX_KB = 300

export const linesOf = (code: string) => (code ? code.split("\n").length : 0)
const count = (n: number) => n.toLocaleString("en-US")

// Too much code is turned down, never cut: half of it would be a broken section.
export function tooMuch(code: string): string {
  const lines = linesOf(code)
  if (lines > MAX_LINES) return `That’s ${count(lines)} lines of code, and one section takes up to ${count(MAX_LINES)}. Split it into two sections.`
  const kb = Math.ceil(code.length / 1000)
  if (kb > MAX_KB) return `That’s ${count(kb)} KB of code, and one section takes up to ${MAX_KB}. If there are photos inside the code, put them in with “Add a photo” instead.`
  return ""
}

const SVG = ["svg", "g", "path", "circle", "ellipse", "line", "polyline", "polygon", "rect", "defs", "lineargradient", "radialgradient", "stop", "clippath", "mask", "text", "tspan"]
const DRAWN = ["d", "points", "x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "dx", "dy", "transform", "opacity", "offset", "fill*", "stroke*", "clip*", "mask", "stop-*", "gradient*", "font-*", "text-anchor", "letter-spacing"]

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    ...["img", "picture", "source", "video", "audio", "track", "iframe", "details", "summary", "del", "ins", "progress", "meter"],
    ...["form", "fieldset", "legend", "label", "input", "select", "option", "optgroup", "textarea", "button"],
    ...SVG,
  ],
  allowedAttributes: {
    "*": ["id", "class", "style", "title", "lang", "dir", "role", "aria-*", "hidden", "tabindex", "width", "height"],
    a: ["href", "target", "rel", "download"],
    img: ["src", "srcset", "sizes", "alt", "loading", "decoding", "fetchpriority"],
    source: ["src", "srcset", "sizes", "media", "type"],
    video: ["src", "poster", "controls", "autoplay", "muted", "loop", "playsinline", "preload"],
    audio: ["src", "controls", "loop", "muted", "preload"],
    track: ["src", "kind", "srclang", "label", "default"],
    iframe: ["src", "allow", "allowfullscreen", "loading", "referrerpolicy", "sandbox"],
    details: ["open", "name"],
    ol: ["start", "reversed", "type"],
    td: ["colspan", "rowspan", "headers"],
    th: ["colspan", "rowspan", "headers", "scope"],
    col: ["span"],
    colgroup: ["span"],
    time: ["datetime"],
    progress: ["value", "max"],
    meter: ["value", "min", "max", "low", "high", "optimum"],
    form: ["action", "method", "target", "name", "autocomplete", "novalidate"],
    label: ["for"],
    input: ["type", "name", "value", "placeholder", "required", "checked", "disabled", "readonly", "min", "max", "step", "pattern", "minlength", "maxlength", "autocomplete", "inputmode"],
    select: ["name", "required", "multiple", "disabled", "autocomplete"],
    option: ["value", "selected", "disabled"],
    optgroup: ["label", "disabled"],
    textarea: ["name", "rows", "cols", "placeholder", "required", "maxlength", "disabled", "readonly", "autocomplete"],
    button: ["type", "name", "value", "disabled"],
    svg: ["viewbox", "xmlns", "preserveaspectratio", "focusable", ...DRAWN],
    ...Object.fromEntries(SVG.slice(1).map((tag) => [tag, ["id", "pathlength", ...DRAWN]])),
  },
  // An empty choice in a form stays empty.
  nonBooleanAttributes: sanitizeHtml.defaults.nonBooleanAttributes.filter((name) => name !== "value"),
  selfClosing: [...sanitizeHtml.defaults.selfClosing, "source", "track"],
  nonTextTags: ["script", "style", "noscript", "template", "title", "object", "xmp"],
  allowedSchemes: ["https", "http", "mailto", "tel", "sms"],
  allowedSchemesByTag: { img: ["https", "http", "data"], iframe: ["https"], form: ["https"] },
  allowProtocolRelative: false,
  // Checking the style attribute rewrites it. It can't run code as it is.
  parseStyleAttributes: false,
  transformTags: {
    // Code made for React says className.
    "*": (tagName, { classname, ...attribs }) => ({ tagName, attribs: classname ? { class: classname, ...attribs } : attribs }),
    img: (tagName, attribs) => ({ tagName, attribs: { loading: "lazy", decoding: "async", ...attribs } }),
    // A map or a video works in here, but can't take the visitor off the page.
    iframe: (tagName, attribs) => ({
      tagName,
      attribs: { loading: "lazy", ...attribs, sandbox: "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation" },
    }),
  },
}

// `scope` is the selector of the section.
export function ownCode(code: string, scope: string) {
  const { html, css } = sortCode(code)
  return { html: sanitizeHtml(html, OPTIONS), css: ownCss(css, scope) }
}

// Without a name for what it reads, postcss makes up a random one, and Next can't
// build a page ahead of time that does. A source map the CSS mentions stays unread.
const READ_AS = { from: "section://own-code", map: false } as const

const KEYFRAMES = /keyframes$/i
// "body .card" in somebody's page is ".card" in the section, and "body" the section itself.
const WHOLE_PAGE = /^(?:(?:html|:root)(?![\w-])(?:\s+(?=body(?![\w-])))?)?(?:body(?![\w-]))?/i

// Every selector starts with the one of the section. A rule inside another one
// follows it already, and the steps of an animation aren't selectors.
function keepInside(scope: string, container: Container<AnyNode>) {
  container.each((node) => {
    if (node.type === "atrule" && !KEYFRAMES.test(node.name)) keepInside(scope, node)
    if (node.type !== "rule") return
    node.selectors = node.selectors.map((selector) => {
      const [page] = WHOLE_PAGE.exec(selector)!
      return page ? scope + selector.slice(page.length) : `${scope} ${selector}`
    })
  })
}

// A string that's left open ends with its line, and an address without quotes at
// its ")". That's how a browser reads them. postcss goes on to the next quote, and
// the rules in between would reach the whole page.
const STRINGS = /\/\*[\s\S]*?(?:\*\/|$)|url\(\s*(?=[^\s"'])(?:\\[\s\S]|[^\\)])*(?:\)|$)|(["'])(?:\\[\s\S]|(?!\1)[^\\\n])*(\1)?|\\[\s\S]/gi
const ADDRESS = /^url\(\s*((?:\\[^\n]|[^\s"'()\\])*)\s*\)$/i
const closeStrings = (css: string) =>
  css.replace(/\f/g, "\n").replace(STRINGS, (piece: string, quote?: string, end?: string) => {
    if (quote) return end ? piece : piece + quote
    return /^url/i.test(piece) ? `url(${ADDRESS.exec(piece)?.[1] ?? ""})` : piece
  })

// Whether a browser reads it to its end and no further: every string and every
// bracket in it is closed.
const CLOSES: Record<string, string> = { "(": ")", "[": "]", "{": "}" }
function isWhole(text: string): boolean {
  const bare = text.replace(/\\[^\n]|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|url\((?:\\[^\n]|[^\s"'()\\])*\)/gi, "")
  if (/["'\\]|\/\*/.test(bare)) return false
  const open: string[] = []
  for (const char of bare.match(/[()[\]{};]/g) ?? []) {
    if (CLOSES[char]) open.push(CLOSES[char])
    else if (char === ";" ? !open.length : open.pop() !== char) return false
  }
  return !open.length
}

// The CSS is written anew from what was read, never copied. So nothing that's
// left over between two rules gets on the page, and nothing in one can end it early.
function write(nodes: AnyNode[]): string {
  return nodes
    .flatMap((node) => {
      if (node.type === "decl") {
        const style = `${node.prop}: ${node.value}${node.important ? " !important" : ""}`
        // "*zoom: 1" was for one old browser. All others skip it.
        return isWhole(style) && !/[*_]$/.test(node.raws.before ?? "") ? `${style};` : []
      }
      if (node.type !== "rule" && node.type !== "atrule") return []
      const start = node.type === "rule" ? node.selector : `@${node.name}${node.params && ` ${node.params}`}`
      if (!isWhole(start)) return []
      if (!node.nodes) return `${start};`
      const inside = write(node.nodes)
      return inside ? `${start} { ${inside.replace(/;$/, "")} }` : []
    })
    .join(" ")
}

// `pieces` are read one by one: what's left open in one of them ends with it.
// A hundred blocks inside each other are a mistake that takes minutes to read.
function ownCss(pieces: string[], scope: string): string {
  const roots = pieces.filter((css) => !/(?:\{[^{}]*){100}/.test(css)).map((css) => safeParse(closeStrings(css), READ_AS))
  // Animations have one set of names for the whole page: the section's get its key.
  const names = new Map<string, string>()
  for (const root of roots) {
    // A style outside of any rule, like a variable of Sass, would take the rule after it along.
    root.each((node) => void (node.type === "decl" && node.remove()))
    root.walkAtRules((rule) => {
      if (/^(import|charset|namespace|property|layer)$/i.test(rule.name) && !rule.nodes) rule.remove()
      if (!KEYFRAMES.test(rule.name)) return
      const name = rule.params.trim()
      names.set(name, `${name}-${scope.replace(/[^\w-]/g, "")}`)
      rule.params = names.get(name)!
    })
    keepInside(scope, root)
  }
  for (const root of roots) {
    root.walkDecls(/^(-webkit-)?animation(-name)?$/i, (declaration) => {
      declaration.value = declaration.value.replace(/[\w-]+/g, (word) => names.get(word) ?? word)
    })
  }
  // Never the end of the <style> it goes in.
  return roots.map((root) => write(root.nodes)).filter(Boolean).join("\n").replaceAll("</", "<\\/")
}

// What the editor says about code that won't be on the page as typed, or that
// still misses its other half.
export function notesOn(code: string): string[] {
  const { html, css, js } = sortCode(code)
  const styled = css.join("").trim() !== ""
  const notes: string[] = []
  if (js || /<[^<>]+\son\w+\s*=|javascript:/i.test(html)) notes.push("JavaScript doesn’t run in here, so it’s left out. The HTML and CSS around it stay.")
  if (/<link\b[^<>]*stylesheet|@import\b/i.test(code)) notes.push("Links to other style files are left out. Paste their CSS here instead.")
  if (/(?:^|[\s;{])(?:\$[a-z_][\w-]*\s*:|@(?:mixin|include|extend|use|apply|tailwind|theme)\b)/i.test(css.join("\n"))) notes.push("Sass and Tailwind don’t work in here. Paste the finished CSS instead.")
  if (!styled && /<[^<>]+\sclass(?:name)?\s*=/i.test(html)) notes.push("There’s no CSS in here yet. Paste it under the HTML, and the section gets its design.")
  if (styled && !html.trim()) notes.push("There’s no HTML in here yet. Paste it in too, and the section shows up.")
  return notes
}
