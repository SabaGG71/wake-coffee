// Custom code as it's pasted, sorted into HTML and CSS (src/cms/own-code.ts).
// To a browser, CSS outside a <style> is text like any other and shows on the
// page. But people paste the two one after the other, often straight from a
// chat. So CSS counts wherever it stands between the tags. JavaScript doesn't
// run in a section: it's left out here instead of showing up as text.
//
// When it isn't sure, it's a word of the page: one too many can be seen and
// taken out, one that's gone can't. And all of this runs with every key that's
// typed, so nothing in here may read the same text over and over.

// `css` comes in pieces: one that isn't finished doesn't take the next with it.
export type Sorted = { html: string; css: string[]; js: boolean }

export function sortCode(code: string): Sorted {
  // Code copied off a page can have other spaces in it, which CSS doesn't know.
  return sort(fromChat(code.replace(/\r\n?/g, "\n").replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b\ufeff]/g, "")))
}

function sort(text: string): Sorted {
  const { at, next, spaces, lineEnd, firstTag, css, script, label, ending } = reader(text)
  const sorted: Sorted = { html: "", css: [], js: false }
  let index = 0
  // Code starts a line, or comes right after a closing tag or other code. Right
  // after an opening one it's what the page says: "<b>a { b: c }</b>".
  let fresh = true
  // How many elements are open. In one, a line with nothing but "CSS" is a word too, not a label.
  let inside = 0
  while (index < text.length) {
    if (fresh) {
      const start = spaces(index)
      sorted.html += text.slice(index, start)
      index = start
      const from = inside ? index : label(index)
      const styles = css(from)
      const end = styles.css ? styles.end : script(from)
      if (styles.css) sorted.css.push(styles.css)
      else if (end > from) sorted.js = true
      if (end > index) {
        index = end
        continue
      }
    }
    if (text.startsWith("<!--", index)) {
      // One that never ends would hide everything after it.
      const end = next("-->", index)
      index = end < 0 ? lineEnd(index) : end + 3
      fresh = true
      continue
    }
    const tag = at(TAG, index)
    if (tag) {
      const [, slash, word = ""] = /^<(\/?)([a-z][\w-]*)/i.exec(tag) ?? []
      const name = word.toLowerCase()
      const from = index
      const inner = index + tag.length
      const end = !slash && WHOLE.has(name) ? ending(name, inner) : -1
      index = end < 0 ? inner : end + at(TAG, end)!.length
      if (name === "script") sorted.js = true
      else if (name !== "style") sorted.html += text.slice(from, index)
      // One that never ends, or has HTML in it by mistake, is read on from its start.
      else if (end < 0 || firstTag(inner) < end) index = inner
      else sorted.css.push(fromStyle(tag, text.slice(inner, end)))
      const holds = name !== "" && !ALONE.has(name) && end < 0 && !tag.endsWith("/>")
      if (holds && !slash) inside++
      else if (holds && inside) inside--
      fresh = !holds || slash === "/"
      continue
    }
    const words = at(WORDS, index)!
    sorted.html += words
    index += words.length
    fresh = words.endsWith("\n")
  }
  return sorted
}

// What a <style> holds. The old wrapping around it isn't CSS, and one for a
// phone or for paper stays that way.
function fromStyle(tag: string, inner: string): string {
  const css = withoutLines(inner.replace(/<!--|-->|<!\[CDATA\[|\]\]>/g, ""))
  const media = /\smedia\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag)?.slice(1).find(Boolean)
  return media ? `@media ${media} {\n${css}\n}` : css
}

// The whole answer of a chat, with its code between lines of ```: only the code
// counts, not what's said around it.
function fromChat(text: string): string {
  if (!/^[ \t]*```/m.test(text)) return text
  const isCode = (block: string) => {
    const { html, css } = sort(block.replace(/`[^`\n]*`/g, ""))
    return css.length > 0 || /<[a-z!/]/i.test(html)
  }
  let code = ""
  let block = ""
  let language: string | null = null
  const finish = () => {
    if (language === null) code += isCode(block) ? block : "\n"
    else if (/^(?:css\d?|scss|sass|less|postcss)$/.test(language)) code += `<style>\n${block}</style>\n`
    else code += SCRIPTS.test(language) ? "<script></script>\n" : block
  }
  for (const line of text.split("\n")) {
    const mark = /^[ \t]*`{3,}[ \t]*([\w+#.-]*)/.exec(line)
    if (!mark) {
      block += `${line}\n`
      continue
    }
    finish()
    // Without a language it's the end of one, also of one that wasn't copied from its start.
    language = mark[1].toLowerCase().split(".").pop() || (language === null && !isCode(block) ? "" : null)
    block = ""
  }
  finish()
  return code
}
const SCRIPTS = /^(?:[cm]?[jt]s|javascript|typescript|json\w*|bash|sh|shell|zsh|console|powershell|python|py|sql|ya?ml|toml|diff)$/

// ---- What code looks like ---------------------------------------------------------

const TAG = /<\/?[a-z!?](?:"[^"]*"|'[^']*'|[^"'>])*>|<\/?[a-z!?][^>]*>?/iy
const WORDS = /<?[^<\n]*\n?/y
// Read in one go, up to their end tag. What's in a <pre> or a <code> is there to be seen.
const WHOLE = new Set(["style", "script", "pre", "code", "kbd", "samp", "textarea", "title", "noscript", "template", "xmp"])
// Nothing is in them, or everything is.
const ALONE = new Set("area base br col embed hr img input link meta source track wbr html head body style script".split(" "))

const ELEMENTS = new Set(
  `a abbr acronym address applet area article aside audio b base bdi bdo big blockquote body br button canvas caption center cite code col colgroup data datalist dd del details dfn
  dialog dir div dl dt em embed fieldset figcaption figure font footer form frame frameset h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main
  map mark marquee menu meta meter nav nobr noscript object ol optgroup option output p param picture pre progress q rp rt ruby s samp script search section select slot small source span
  strike strong style sub summary sup table tbody td template textarea tfoot th thead time title tr track tt u ul var video wbr svg animate animatetransform circle clippath defs desc
  ellipse filter foreignobject g image line lineargradient marker mask path pattern polygon polyline radialgradient rect stop symbol text textpath tspan use`.split(/\s+/),
)

// The language over a block of code, or a line that announces it, and the buttons some chats have there.
const LABEL =
  /(?:[#*_`\d.) \t-]{0,12}(?:step \d+[:.)]? *)?(?:[\w-]+[./])*(?:html5?|css3?|scss|javascript|js)(?: (?:code|file|markup|structure|styles?|part|section))?(?: ?\([\w ./-]{0,40}\))?|[^\n<{};]{0,120}\b(?:html|css|javascript)\b[^\n<{};]{0,60}:)[:*_` \t-]{0,8}(?=\n)/iy
const BUTTON = /(?:copy(?: code)?|edit|run(?: code)?|preview|result|download|wrap|expand|collapse)[ \t]*(?=\n)/iy

const CSS_PIECE = /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|url\([ \t]*[^\s"')][^)\n]*\)|\\[\s\S]/iy
const AT_BLOCK =
  /@(?:-[a-z]+-)?(?:media|supports|container|layer|keyframes|font-face|property|page|counter-style|starting-style|scope|view-transition|position-try|font-feature-values|font-palette-values|document|viewport|mixin|include|function|theme|utility)\b/iy
const AT_LINE = /@(?:(?:import|charset|use|forward|plugin|config|source)\s*(?:["']|url\()|layer\s+[\w.-]+(?:\s*,\s*[\w.-]+)*\s*;|namespace\s+(?:[\w-]+\s+)?(?:["']|url\()|(?:include|tailwind)\s+[\w-]+)/iy
const SASS_VARIABLE = /\$[a-z_][\w-]*\s*:[^;{}\n]*;/iy
const SELECTOR_START = /[\w.#:*&[\\\u0080-\uffff]/y
const LONGEST_SELECTOR = 20_000
// One part of a selector, without what's in its brackets: \u0001 stands for (), \u0002 for [].
const COMPOUND = /^([a-z][\w-]*|[*&])?((?:[.#](?:-?[a-z_\u0080-\uffff]|--)[\w\u0080-\uffff-]*|::?-?[a-z][\w-]*\u0001?|\u0002)*)$/i
// What a block starts with: a style, a rule inside it, or nothing.
const INSIDE = /[$\w-]+\s*:|[@&.#:*>+~[}]|[a-z][^;{}]*\{|[\w-]*$/iy
// Between two rules, once it's sure to be CSS: a brace too many, the end of a comment.
const EXTRA = /[};]|\*\//y

// Only what can't be words on a page.
const JS_START = new RegExp(
  [
    "(?:export\\s+)?(?:const|let|var)\\s+(?:[\\w$]+(?:\\s*:[^=;\\n]{1,80})?|[[{][^=<]{0,500}[\\]}])\\s*=(?!=)",
    "(?:let|var)\\s+[\\w$]+(?:\\s*,\\s*[\\w$]+)+\\s*;",
    "(?:let|var)\\s+[\\w$]+\\s*;(?=\\s*(?:(?:const|let|var)\\s+[\\w$]+\\s*[=;]|(?:async\\s+)?function\\b|[\\w$]+(?:\\.[\\w$]+)*\\s*[(=]))",
    "(?:export\\s+(?:default\\s+)?)?(?:async\\s+)?function\\b[^\\n]*\\)\\s*\\{",
    "(?:export\\s+(?:default\\s+)?)?class\\s+[A-Z][\\w$]*(?:\\s+extends\\s+[\\w$.]+)?\\s*\\{\\s*(?:$|[}/]|[\\w$# ]+[(=;])",
    "export\\s+(?:default\\b|\\{)",
    "import\\s*(?:[\"'(]|[^;\"'<]{1,500}\\sfrom\\s*[\"'])",
    // "cups.forEach(", "gsap.to(" and "button.onclick =", but not "menu.pdf (2 MB)".
    "[a-zA-Z_$][\\w$]*(?:\\.[a-zA-Z_$][\\w$]*)+(?:\\(|\\s*[+-]?=(?!=))",
    "(?:alert|fetch|require|setTimeout|setInterval|requestAnimationFrame|addEventListener|jQuery)\\(",
    "[a-z_$][\\w$]*\\([^()\\n]*\\);",
    "\\$(?:\\(\\s*(?:[\"'(]|(?:document|window|this|function|async)\\b)|\\.[a-z]\\w*\\()",
    "new\\s+[A-Z][\\w$.]*\\(",
    "(?:if|for|while|switch)\\s*\\([^\\n]*\\)\\s*\\{",
    "try\\s*\\{",
    "[;!(]\\s*\\(?\\s*(?:async\\s*)?(?:function\\b|\\([^()\\n]{0,200}\\)\\s*=>|[\\w$]+\\s*=>)",
    "[\"']use strict[\"']",
    "[[{]\\s*\"[\\w@$-]+\"\\s*:",
  ].join("|"),
  "y",
)
// It's over where somebody goes on in words: "Book the cart today."
const SENTENCE = /[A-Z\u0080-\uffff][\w\u0080-\uffff'’,&-]*(?: [\w\u0080-\uffff'’,&-]+)+[.!?:]?[ \t]*(?:\n|$)/y
const JS_STRING = /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/y
const JS_PATTERN = /\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\/[a-z]*/y

// "Menu {" and "Table {" start with words: tags are written small, or all in capitals.
const isElement = (name: string) => /^(?:[*&]|[a-z][a-z\d]*-)/.test(name) || (ELEMENTS.has(name.toLowerCase()) && !/^[A-Z][a-z]/.test(name))

// What stands in front of a "{". With a class, an id or a state in it, it's sure
// to be CSS. With nothing but tags it can still be words.
function selector(words: string): "sure" | "tags" | "no" {
  let bare = words.replace(/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g, "").replace(/\\[\s\S]/g, "_")
  // ":not(.a)" and "[type=text]", from the inside out.
  for (let last = ""; bare !== last; ) {
    last = bare
    bare = bare.replace(/\([^()]*\)/g, "\u0001").replace(/\[[^[\]]*\]/g, "\u0002")
  }
  const parts = bare.split(/[\s,>+~]+/).filter(Boolean)
  let sure = false
  for (const part of parts) {
    const [, element, rest] = COMPOUND.exec(part) ?? []
    if (rest === undefined || (element && !isElement(element))) return "no"
    if (rest) sure = true
  }
  return sure ? "sure" : parts.length ? "tags" : "no"
}

// A line after "//" is a comment to people and to Sass. A browser would lose the style under it.
function withoutLines(css: string): string {
  return css.replace(/"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|\/\*[\s\S]*?\*\/|url\([^)\n]*\)|\/\/[^\n]*/gi, (piece, index) =>
    piece.startsWith("//") && css[index - 1] !== ":" ? "" : piece,
  )
}

// ---- Reading ----------------------------------------------------------------------

// Everything here takes the place to look at and gives back where that ends. If
// there's none of it, that's the same place.
function reader(text: string) {
  // What the pattern finds right at `index`.
  function at(pattern: RegExp, index: number): string | undefined {
    pattern.lastIndex = index
    return pattern.exec(text)?.[0]
  }
  // Where `mark` comes next, or -1. A long way without one is only looked through once.
  const looked = new Map<string, { from: number; found: number }>()
  function next(mark: string, from: number): number {
    const last = looked.get(mark)
    if (last && from >= last.from && (last.found < 0 || from <= last.found)) return last.found
    const found = text.indexOf(mark, from)
    looked.set(mark, { from, found })
    return found
  }
  const spaces = (index: number) => index + at(/\s*/y, index)!.length
  const lineEnd = (index: number) => {
    const end = text.indexOf("\n", index)
    return end < 0 ? text.length : end
  }

  // A real one, not the "<" of "(400px<width<800px)".
  function isTag(index: number): boolean {
    const name = at(/<\/?[a-z][\w-]*(?=[\s/>]|$)/iy, index)?.replace(/^<\/?/, "").toLowerCase()
    return name !== undefined && (ELEMENTS.has(name) || name.includes("-"))
  }

  // One that never ends, or runs into the next, only goes to the end of its line.
  function comment(index: number): number {
    if (!text.startsWith("/*", index)) return text.startsWith("//", index) ? lineEnd(index) : index
    const end = next("*/", index + 2)
    const other = next("/*", index + 2)
    return end < 0 || (other >= 0 && other < end) ? lineEnd(index) : end + 2
  }

  // Past spaces and comments. Many of them are read once, not from every line.
  let skipped = { from: 0, to: 0 }
  function skip(from: number): number {
    if (from < skipped.from || from >= skipped.to) {
      let index = from
      for (let last = -1; index > last; ) {
        last = index
        index = comment(spaces(index))
      }
      skipped = { from, to: index }
    }
    return skipped.to
  }

  // ---- CSS

  // Past strings, addresses and comments, up to `done` or a tag: a block without its "}" ends there.
  function through(from: number, done: (char: string) => boolean): number {
    let index = from
    while (index < text.length) {
      const char = text[index]
      const past = char === "/" ? comment(index) : /["'\\u]/i.test(char) ? index + (at(CSS_PIECE, index)?.length ?? 0) : index
      if (past > index) index = past
      else if (done(char) || (char === "<" && isTag(index))) return index
      else index++
    }
    return index
  }
  const firstTag = (from: number) => through(from, () => false)

  function block(open: number): number {
    let depth = 0
    const end = through(open, (char) => {
      if (char === "{") depth++
      else if (char === "}") depth--
      return depth === 0
    })
    return depth === 0 ? end + 1 : end
  }

  // The next "{", "}", ";" or tag. Long text without any of them is read once too.
  let stopped = { from: 0, to: 0 }
  function stop(from: number): number {
    if (from < stopped.from || from >= stopped.to) stopped = { from, to: through(from, (char) => char === "{" || char === "}" || char === ";") }
    return stopped.to
  }

  function rule(from: number): number {
    const variable = at(SASS_VARIABLE, from)
    if (variable) return from + variable.length
    if (text[from] === "@") {
      if (at(AT_BLOCK, from) && text[stop(from)] === "{") return block(stop(from))
      if (!at(AT_LINE, from)) return from
      return text[stop(from)] === ";" ? stop(from) + 1 : lineEnd(from)
    }
    const open = at(SELECTOR_START, from) ? stop(from) : from
    if (text[open] !== "{" || open === from || open - from > LONGEST_SELECTOR) return from
    const words = text.slice(from, open)
    // It only goes on in the next line after a comma or a ">". Without one, this line isn't part of it.
    const line = words.indexOf("\n")
    if (line >= 0 && !/[,>+~(]$/.test(words.slice(0, line).trimEnd()) && /^\s*[^\s,>+~)]/.test(words.slice(line))) return from
    const kind = selector(words)
    if (kind === "no" || (kind === "tags" && at(INSIDE, skip(open + 1)) === undefined)) return from
    const end = block(open)
    const inside = text.slice(open + 1, end).trimEnd()
    // "#coffee {see the menu}" isn't. Neither a style nor a rule is in it.
    return !inside.endsWith("}") || text[skip(open + 1)] === "}" || /[:@]/.test(inside) ? end : from
  }

  // One rule after the other, with nothing but comments between them.
  function css(from: number): { css: string; end: number } {
    let found = ""
    let index = from
    for (;;) {
      const start = skip(index)
      const end = rule(start)
      const extra = found && end === start ? at(EXTRA, start) : undefined
      if (end === start && !extra) return { css: withoutLines(found), end: found ? start : from }
      if (end > start) found += `${text.slice(start, end)}\n`
      index = end + (extra?.length ?? 0)
    }
  }

  // ---- JavaScript

  function script(from: number): number {
    const start = skip(from)
    if (at(JS_START, start) === undefined) return from
    return scriptEnd(start, true) ?? scriptEnd(start, false) ?? text.length
  }

  // At a tag, a CSS rule, a label or a sentence, outside all of its brackets. In
  // case one of those is missing, a line that isn't indented can end it anywhere.
  function scriptEnd(from: number, templates: boolean): number | undefined {
    // How many brackets are open, counted anew in every ${ } of a template. The text of one is -1.
    const open = [0]
    let before = ""
    let index = from
    while (index < text.length) {
      const char = text[index]
      if (open.at(-1) === -1) {
        const code = text.startsWith("${", index)
        if (char === "`") open.pop()
        else if (code) open.push(0)
        index += char === "\\" || code ? 2 : 1
        continue
      }
      if (char === "<" && open.length === 1 && open[0] <= 0 && isTag(index)) return index
      const piece = char === "/" ? !/[\w$)\]]/.test(before) && at(JS_PATTERN, index) : at(JS_STRING, index)
      const past = Math.max(char === "/" ? comment(index) : index, index + (piece || "").length)
      if (past > index) {
        before = ")"
        index = past
        continue
      }
      index++
      if (char === "`" && templates) open.push(-1)
      else if (/[([{]/.test(char)) open[open.length - 1]++
      else if (char === "}" && open.length > 1 && open.at(-1) === 0) open.pop()
      else if (/[)\]}]/.test(char)) open[open.length - 1]--
      if (char.trim()) before = char
      if (open.length > 1 || !/[\n;}]/.test(char)) continue
      const start = spaces(index)
      if ((open[0] <= 0 || (char === "\n" && start === index)) && startsOther(start)) return start
    }
    // A template that never ends: read again as if it weren't one.
    return open.length > 1 ? undefined : text.length
  }
  const startsOther = (index: number) =>
    isTag(index) || text.startsWith("<!", index) || rule(index) > index || label(index) > index || at(SENTENCE, index) !== undefined

  // ---- Labels

  // Only right over some code. Anywhere else it's a word of the page.
  function label(from: number): number {
    let index = from
    for (let lines = 0; lines < 6; lines++) {
      const line = at(LABEL, index) ?? (lines ? at(BUTTON, index) : undefined)
      if (line === undefined) break
      index = spaces(index + line.length)
    }
    if (index === from) return from
    const code = skip(index)
    const tag = (isTag(index) || text.startsWith("<!", index)) && at(/<\/|<br\b/iy, index) === undefined
    return tag || rule(code) > code || at(JS_START, code) !== undefined ? index : from
  }

  // Where the end tag of a <style> or a <pre> starts, or -1. Looked up once for all of them.
  const ends = new Map<string, number>()
  function ending(name: string, from: number): number {
    const known = ends.get(name)
    if (known === -1 || (known !== undefined && known >= from)) return known
    const tag = new RegExp(`</${name}\\s*>`, "gi")
    tag.lastIndex = from
    const end = tag.exec(text)?.index ?? -1
    ends.set(name, end)
    return end
  }

  return { at, next, spaces, lineEnd, firstTag, css, script, label, ending }
}
