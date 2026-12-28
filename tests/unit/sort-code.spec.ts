import { expect, test } from "@playwright/test"
import { sortCode, type Sorted } from "@/cms/sort-code"

// HTML and CSS in one box, the way people paste them.

const HTML = `<h2>What’s in the cup?</h2>
<p class="lead">Four coffees, layer by layer: a > b, 5 < 6.</p>
<div class="cup" title="one > two">
  <span class="milk">Milk</span>
</div>
<a class="quote" href="#quote">Get my custom quote</a>
`
const CSS = `.lead {
  font-size: 1.25rem;
}

.cup > span:first-child, .cup::after { content: "}"; border-radius: 0.3rem 0.3rem 0 0; }

@media (max-width: 800px) {
  .cup {
    width: 7rem;
  }
}
`
const flat = (text: string) => text.replace(/\s+/g, " ").trim()
const sorted = (code: string) => {
  const { html, css, js } = sortCode(code)
  return { html: flat(html), css: flat(css.join(" ")), js }
}
const both = { html: flat(HTML), css: flat(CSS), js: false }

const PASTES: Record<string, string> = {
  "the CSS after the HTML": `${HTML}\n${CSS}`,
  "the CSS first": `${CSS}\n${HTML}`,
  "nothing between them": HTML.trim() + CSS.trim(),
  "all on one line": `${flat(HTML)} ${flat(CSS)}`,
  "the CSS in a <style>": `<style>\n${CSS}</style>\n${HTML}`,
  "a <style> that never ends": `<style>\n${CSS}\n${HTML}`,
  "lines from Windows": `${HTML}\n${CSS}`.replaceAll("\n", "\r\n"),
  "spaces copied off a web page": `${HTML}\n${CSS}`.replaceAll(" ", "\u00a0"),
  "the names over them": `HTML:\n\n${HTML}\nCSS:\n\n${CSS}`,
  "the names and buttons of a chat": `html\nCopy\nEdit\n${HTML}\ncss\nCopy code\n${CSS}`,
  "file names": `index.html\n${HTML}\n**styles.css**\n${CSS}`,
  "the whole answer of a chat": `Sure! Put the \`<style>\` in the head {or not}:\n\n\`\`\`html\n${HTML}\`\`\`\n\nAnd the CSS:\n\n\`\`\`css\n${CSS}\`\`\`\n\nLet me know what you think!`,
  "an answer copied from the middle": `${HTML}\`\`\`\n\n\`\`\`css\n${CSS}\`\`\``,
}
for (const [name, code] of Object.entries(PASTES)) {
  test(`HTML and CSS are told apart: ${name}`, () => {
    expect(sorted(code)).toEqual(both)
  })
}

test("every kind of CSS counts, wherever it stands", () => {
  const css = (code: string) => {
    const { html, css } = sorted(`<p>One</p>\n${code}\n<p>Two</p>`)
    expect(html, code).toBe("<p>One</p> <p>Two</p>")
    return css
  }
  for (const code of [
    "*, *::before { margin: 0 }",
    ":root { --a: 1px } a:hover, h2 > .b ~ p + p { top: 0 }",
    `#x[data-a="}"] { top: 0 } .md\\:flex { top: 0 } .ყავა { top: 0 }`,
    `li:not(.a, :nth-child(2n + 1))::after { content: "{<b>" }`,
    `@import url("https://x.test/a.css"); .a { top: 0 }`,
    "@media (400px<width<800px) { .a { top: 0 } } @keyframes a { from { top: 0 } 50% { top: 1px } }",
    `.a { background: url(data:image/svg+xml;utf8,<svg><path/></svg>) } .b { background: url("data:image/svg+xml,<svg>{}</svg>") }`,
    ".a { color: red; &:hover { top: 0 } .b { top: 0 } @media print { top: 0 } }",
  ]) {
    expect(css(code)).toBe(code)
  }
  // Notes in it, a brace too many, and one that's missing.
  expect(css("/* Cups */ .a { top: 0 } /* { */ } \n// more\n.b { top: 0 } /* end */")).toBe(".a { top: 0 } .b { top: 0 }")
  expect(css(".a { top: 0 } .b { top: 0;")).toBe(".a { top: 0 } .b { top: 0;")
})

test("JavaScript is left out, not shown", () => {
  const js = `// Opens it
const cups = document.querySelectorAll(".cup")
cups.forEach((cup) => {
  cup.innerHTML = \`
    <b>Hi</b>
  \`
})`
  for (const code of [`${HTML}\n${CSS}\n${js}`, `${HTML}\n${js}\n${CSS}`, `${HTML}\nCSS\n${CSS}\nJavaScript:\n${js}`, `${HTML}<script>${js}</script>\n${CSS}`, `\`\`\`html\n${HTML}\`\`\`\n\`\`\`css\n${CSS}\`\`\`\n\`\`\`js\n${js}\n\`\`\``]) {
    expect(sorted(code)).toEqual({ ...both, js: true })
  }
})

test("words stay words", () => {
  for (const words of [
    "Hello {name}, welcome",
    "Menu { see below }",
    "a cup of coffee; a table; a menu",
    "<p>Open the</p> window. We pour (a lot) there.",
    "<b>Corporate</b> function (up to 200 guests)",
    "@wakemobilecafe { follow }",
    "Let us bring the coffee.",
    "<li>CSS</li> HTML and CSS",
    "Two for $(5), {{ name }}, * {best}, #1 {in town}",
    "<pre>.a { color: red }</pre> <p>Use <code>.a { color: red }</code></p>",
  ]) {
    expect(sorted(words)).toEqual({ html: words, css: "", js: false } satisfies Omit<Sorted, "css"> & { css: string })
  }
})

test("the most a section takes is sorted while somebody types", () => {
  const most = (line: string) => `${line}\n`.repeat(Math.min(10_000, Math.floor(300_000 / (line.length + 1))))
  for (const line of [HTML.trim(), CSS.trim(), "a cup of coffee and a table", "a", "//", "html", "const a", ".a:not(", `<a "`, "<style>", "<pre>", "/*", ".a {", "```"]) {
    const start = performance.now()
    sortCode(most(line))
    expect(performance.now() - start, line).toBeLessThan(1_000)
  }
})
