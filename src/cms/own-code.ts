// A section from the client's own HTML and CSS (src/components/blocks/own-code.tsx).
// It's kept as typed and cleaned every time it's drawn, the same way on the site
// and in the editor: nothing in it can run code, tags left open are closed, and
// its CSS reaches only the section itself.
import type { AnyNode, Rule } from "postcss"
import safeParse from "postcss-safe-parser"
import sanitizeHtml from "sanitize-html"

export const MAX_CODE = 60_000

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
    img: (tagName, attribs) => ({ tagName, attribs: { loading: "lazy", decoding: "async", ...attribs } }),
    // A map or a video works in here, but can't take the visitor off the page.
    iframe: (tagName, attribs) => ({
      tagName,
      attribs: { loading: "lazy", ...attribs, sandbox: "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation" },
    }),
  },
}

const COMMENT = /<!--[\s\S]*?-->/g
const STYLE = /<style\b[^>]*>([\s\S]*?)(?:<\/style\s*>|$)/gi

// `scope` is the selector of the section.
export function ownCode(html: string, css: string, scope: string) {
  const styles: string[] = []
  const markup = html.replace(COMMENT, "").replace(STYLE, (_, inside) => {
    styles.push(inside)
    return ""
  })
  return { html: sanitizeHtml(markup, OPTIONS), css: ownCss([...styles, css].join("\n"), scope) }
}

// Without a name for what it reads, postcss makes up a random one, and Next can't
// build a page ahead of time that does. A source map the CSS mentions stays unread.
const READ_AS = { from: "section://own-code", map: false } as const

const KEYFRAMES = /keyframes$/i
// "body .card" in somebody's page is ".card" in the section, and "body" the section itself.
const WHOLE_PAGE = /^(?:(?:html|:root)(?![\w-])(?:\s+(?=body(?![\w-])))?)?(?:body(?![\w-]))?/i

// Nested in another one, or a step of an animation.
function isInner(rule: Rule): boolean {
  for (let up = rule.parent as AnyNode | undefined; up; up = up.parent as AnyNode | undefined) {
    if (up.type === "rule" || (up.type === "atrule" && KEYFRAMES.test(up.name))) return true
  }
  return false
}

function ownCss(css: string, scope: string): string {
  if (!css.trim()) return ""
  const root = safeParse(css, READ_AS)
  // Animations have one set of names for the whole page: the section's get its key.
  const names = new Map<string, string>()
  root.walkAtRules((rule) => {
    if (/^(import|charset|namespace|property|layer)$/i.test(rule.name) && !rule.nodes) rule.remove()
    if (!KEYFRAMES.test(rule.name)) return
    const name = rule.params.trim()
    names.set(name, `${name}-${scope.replace(/[^\w-]/g, "")}`)
    rule.params = names.get(name)!
  })
  root.walkRules((rule) => {
    if (isInner(rule)) return
    rule.selectors = rule.selectors.map((selector) => {
      const [page] = WHOLE_PAGE.exec(selector)!
      return page ? scope + selector.slice(page.length) : `${scope} ${selector}`
    })
  })
  root.walkDecls(/^(-webkit-)?animation(-name)?$/i, (declaration) => {
    declaration.value = declaration.value.replace(/[\w-]+/g, (word) => names.get(word) ?? word)
  })
  // Never the end of the <style> it goes in.
  return root.toString().replaceAll("</", "<\\/")
}

// What the editor says about code that won't be on the page as typed.
export function leftOut(code: string): string {
  return [
    /<script\b|<[^>]+\son\w+\s*=|javascript:/i.test(code) && "JavaScript doesn’t run in here, so it’s left out. The HTML and CSS around it stay.",
    /<link\b[^>]*stylesheet|@import\b/i.test(code) && "Links to other style files are left out. Paste their CSS here instead.",
    code.length > MAX_CODE && `It’s too long. Only the first ${MAX_CODE.toLocaleString("en-US")} characters are saved.`,
  ]
    .filter(Boolean)
    .join(" ")
}
