// Custom code as it's pasted, sorted into HTML and CSS (src/cms/own-code.ts).
// To a browser, CSS outside a <style> is text like any other and shows on the
// page. But people paste the two one after the other, often straight from a
// chat. So CSS counts wherever it stands between the tags. JavaScript doesn't
// run in a section: it's left out here instead of showing up as text.

// `css` comes in pieces: one that isn't finished doesn't take the next with it.
export type Sorted = { html: string; css: string[]; js: boolean }

export function sortCode(code: string): Sorted {
  // Code copied off a page can have other spaces in it, which CSS doesn't know.
  return sort(fromChat(code.replace(/\r\n?/g, "\n").replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b\ufeff]/g, "")))
}

function sort(text: string): Sorted {
  const { css, script, label, ending } = reader(text)
  const sorted: Sorted = { html: "", css: [], js: false }
  let index = 0
  // At the start of a line, or right after a tag or a piece of CSS.
  let fresh = true
  while (index < text.length) {
    if (fresh) {
      const space = match(/\s*/y, text, index)!
      sorted.html += space
      index += space.length
      const named = label(index)
      if (named > index) {
        index = named
        continue
      }
      const styles = css(index)
      if (styles.end > index) {
        if (styles.css) sorted.css.push(styles.css)
        index = styles.end
        continue
      }
      const run = script(index)
      if (run > index) {
        sorted.js = true
        index = run
        continue
      }
    }
    const tag = match(TAG, text, index)
    if (tag) {
      const name = /^<([a-z]+)/i.exec(tag)?.[1].toLowerCase() ?? ""
      const inside = index + tag.length
      const end = WHOLE.has(name) ? ending(name, inside) : -1
      if (name === "script") sorted.js = true
      if (end >= 0) {
        const last = end + match(TAG, text, end)!.length
        if (name === "style") sorted.css.push(text.slice(inside, end).replace(/<!--|-->/g, ""))
        else if (name !== "script") sorted.html += text.slice(index, last)
        index = last
      } else {
        // A <style> that never ends would take everything after it.
        if (name !== "style" && !tag.startsWith("<!--")) sorted.html += tag
        index = inside
      }
      fresh = true
      continue
    }
    const words = match(WORDS, text, index) ?? ""
    sorted.html += words
    index += words.length
    fresh = words.endsWith("\n")
  }
  return sorted
}

// The whole answer of a chat, with its code between lines of ```: only the code
// counts, not what's said around it.
function fromChat(text: string): string {
  if (!/^[ \t]*(?:```|~~~)/m.test(text)) return text
  const parts: { language: string | null; code: string }[] = [{ language: null, code: "" }]
  for (const line of text.split("\n")) {
    const mark = /^[ \t]*(?:`{3,}|~{3,})[ \t]*([\w+#.-]*)/.exec(line)
    const last = parts.at(-1)!
    if (mark) parts.push({ language: mark[1].toLowerCase() || (last.language === null ? "" : null), code: "" })
    else last.code += `${line}\n`
  }
  return parts
    .map(({ language, code }) => {
      if (language === null) {
        const { html, css } = sort(code.replace(/`[^`\n]*`/g, ""))
        return css.length || /<[a-z!/]/i.test(html) ? code : "\n"
      }
      if (/^(?:css|scss|sass|less|postcss)$/.test(language)) return `<style>\n${code}</style>\n`
      return /^(?:|x?html?|xml|svg|te?xt|plaintext)$/.test(language) ? code : "<script></script>\n"
    })
    .join("")
}

// ---- Patterns -------------------------------------------------------------------

// What the pattern finds right at `index`.
function match(pattern: RegExp, text: string, index: number): string | undefined {
  pattern.lastIndex = index
  return pattern.exec(text)?.[0]
}

const TAG = /<!--[\s\S]*?(?:-->|$)|<\/?[a-z!?](?:"[^"]*"|'[^']*'|[^"'>])*>|<\/?[a-z!?][^>]*>?/iy
const TAG_START = /<[a-z!?/]/iy
const WORDS = /<?[^<\n]*\n?/y
// Read in one go, up to their end tag. What's in a <pre> or a <code> is there to be seen.
const WHOLE = new Set(["style", "script", "pre", "code", "textarea", "title", "noscript", "template", "xmp"])

// The language over a block of code, and the buttons some chats have beside it.
const LABEL = /(?:#{1,6} |\*\*|\d[.)] )?(?:[\w-]+\.)?(?:html|css|javascript|js)(?: code)?[ \t]*:?(?:\*\*)?:?[ \t]*(?:\n[ \t]*(?:copy(?: code)?|edit|run|preview)?[ \t]*(?=\n))*\n[ \t]*/iy

const CSS_PIECES = /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|\/\*[\s\S]*?(?:\*\/|$)|url\(\s*[^\s"')][^)]*\)|\\[\s\S]/iy
const CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/y
// Between two rules, once it's sure to be CSS: also a brace too many, and a line of // words.
const CSS_BETWEEN = /\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|[};]/y
const AT_RULE =
  /@(?:-[a-z]+-)?(?:media|supports|container|layer|keyframes|font-face|import|charset|property|namespace|page|counter-style|starting-style|scope|view-transition|position-try|font-feature-values|font-palette-values)\b/iy
const SELECTOR_START = /[\w.#:*&[\\\u0080-\uffff]/y
// What a block starts with: a style, a rule inside it, or nothing.
const INSIDE = /\{(?:\s|\/\*[\s\S]*?\*\/)*(?:[\w-]+\s*:|[@&.#:*>+~[]|\}|$|[a-z][^;{}]*\{)/iy
const LONGEST_SELECTOR = 20_000

const ELEMENTS = new Set(
  `a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed
  fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object ol
  optgroup option output p picture pre progress q rp rt ruby s samp search section select slot small source span strong style sub summary sup table tbody td template textarea tfoot th thead
  time title tr track u ul var video wbr svg g path circle ellipse line polyline polygon rect text tspan defs use symbol stop mask`.split(/\s+/),
)

// Tags, classes and ids, as they stand in front of a "{". Words can stand there
// too, so while it isn't sure yet that this is CSS, only `known` tags count.
function isSelector(words: string, known: boolean): boolean {
  let bare = words
    .replace(/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g, "")
    .replace(/\\[\s\S]/g, "_")
  // ":not(.a)" and "[type=text]", from the inside out.
  for (let last = ""; bare !== last; ) {
    last = bare
    bare = bare.replace(/\([^()]*\)|\[[^[\]]*\]/g, "[]")
  }
  const parts = bare.split(/[\s,>+~]+/).filter(Boolean)
  return (
    parts.length > 0 &&
    parts.every((part) => {
      const [, element, rest] = /^([a-z][\w-]*|\*|&)?((?:[.#][\w\u0080-\uffff-]+|::?[a-z][\w-]*|\[\])*)$/i.exec(part) ?? []
      if (rest === undefined) return false
      return !element || !known || /[*&-]/.test(element) || ELEMENTS.has(element.toLowerCase())
    })
  )
}

const JS_PIECES = /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`|\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*/y
// Only what can't be words on a page.
const JS_START = new RegExp(
  "(?:(?://[^\\n]*)?\\n?[ \\t]*){0,9}(?:" +
    [
      "(?:const|let|var)\\s+(?:[\\w$]+|[[{][^=<]*[\\]}])\\s*(?:=(?!=)|;)",
      "(?:async\\s+)?function\\b[\\s*]*[\\w$]*\\s*\\([^()]*\\)\\s*\\{",
      "(?:document|window|console|localStorage)(?:\\.[\\w$]+)+\\s*(?:\\(|\\[|=)",
      "(?:\\$|jQuery)\\(\\s*[\\w\"'(]",
      "(?:setTimeout|setInterval|requestAnimationFrame|addEventListener)\\(",
      "import\\s+(?:[\\w$]+|\\*\\s+as\\s+\\w+|\\{[^}]*\\})\\s+from\\s*[\"']",
      "class\\s+[\\w$]+(?:\\s+extends\\s+[\\w$.]+)?\\s*\\{",
      "\\(\\s*(?:async\\s*)?(?:function\\b[^{]*\\{|\\([^()]*\\)\\s*=>)",
      "[\"']use strict[\"']",
    ].join("|") +
    ")",
  "y",
)

// ---- Reading ----------------------------------------------------------------------

// Everything here takes the place to look at and gives back where that ends. If
// there's none of it, that's the same place.
function reader(text: string) {
  // Goes on until `done`, past strings, comments and anything else in `pieces`.
  function walk(from: number, pieces: RegExp, done: (char: string, index: number) => boolean): number {
    let index = from
    while (index < text.length) {
      const char = text[index]
      const piece = /["'`/\\u]/i.test(char) && match(pieces, text, index)
      if (piece) index += piece.length
      else if (done(char, index)) return index
      else index++
    }
    return index
  }

  // Stops at a tag too: a block without its "}" ends there.
  function through(from: number, done: (char: string) => boolean): number {
    let brackets = 0
    return walk(from, CSS_PIECES, (char, index) => {
      if (char === "(" || char === "[") brackets++
      else if (char === ")" || char === "]") brackets--
      else if (char === "{" || char === "}" || char === ";") brackets = 0
      // "(400px<width<800px)" isn't one.
      return done(char) || (char === "<" && brackets <= 0 && match(TAG_START, text, index) !== undefined)
    })
  }

  function block(open: number): number {
    let depth = 0
    const end = through(open, (char) => {
      if (char === "{") depth++
      else if (char === "}") depth--
      return depth === 0
    })
    return depth === 0 ? end + 1 : end
  }

  // The next "{", "}", ";" or tag. Long text without any of them is read once, not from every line of it.
  let looked = { from: 0, to: 0 }
  function stop(from: number): number {
    if (from < looked.from || from >= looked.to) looked = { from, to: through(from, (char) => char === "{" || char === "}" || char === ";") }
    return looked.to
  }

  function rule(from: number, first: boolean): number {
    const atRule = match(AT_RULE, text, from)
    if (!atRule && !match(SELECTOR_START, text, from)) return from
    const open = stop(from)
    if (atRule) {
      if (text[open] === "{") return block(open)
      if (text[open] === ";") return open + 1
      return open === text.length && /import|charset/i.test(atRule) ? open : from
    }
    if (text[open] !== "{" || open === from || open - from > LONGEST_SELECTOR) return from
    const selector = text.slice(from, open)
    // A line of words over it isn't part of it.
    if (!isSelector(selector.split("\n", 1)[0], first)) return from
    return isSelector(selector, first) && match(INSIDE, text, open) ? block(open) : from
  }

  function css(from: number): { css: string; end: number } {
    let found = ""
    let index = from
    let end = from
    for (;;) {
      index += match(/\s*/y, text, index)!.length
      const between = match(found ? CSS_BETWEEN : CSS_COMMENT, text, index)
      if (between) {
        end = index += between.length
        continue
      }
      const next = rule(index, !found)
      if (next === index) return { css: found, end }
      found += `${text.slice(index, next)}\n`
      end = index = next
    }
  }

  // Up to a line that starts with a tag or a CSS rule.
  function script(from: number): number {
    const start = match(JS_START, text, from)
    if (!start) return from
    let depth = 0
    return walk(from + start.length, JS_PIECES, (char, index) => {
      if (char === "(" || char === "[" || char === "{") depth++
      else if (char === ")" || char === "]" || char === "}") depth--
      if (char !== "\n" || depth > 0) return false
      const next = index + match(/\n[ \t]*/y, text, index)!.length
      return Boolean(match(/<[a-z!]/iy, text, next) || label(next) > next || css(next).css)
    })
  }

  // Only right over some code. Anywhere else it's a word on the page.
  function label(from: number): number {
    const name = match(LABEL, text, from)
    if (!name) return from
    const next = from + name.length
    return match(/<[a-z!]/iy, text, next) || css(next).css || match(JS_START, text, next) ? next : from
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

  return { css, script, label, ending }
}
