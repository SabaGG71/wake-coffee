import { expect, test } from "@playwright/test"
import { sortCode } from "@/cms/sort-code"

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
const JS = `// Opens it
const cups = document.querySelectorAll(".cup")
cups.forEach((cup) => {
  cup.innerHTML = \`
    <b>\${cup.id}</b>
  \`
})
`
const flat = (text: string) => text.replace(/\s+/g, " ").trim()
const sorted = (code: string) => {
  const { html, css, js } = sortCode(code)
  return { html: flat(html), css: flat(css.join(" ")), js }
}
const both = { html: flat(HTML), css: flat(CSS), js: false }

const FENCE = "```"
const PASTES: Record<string, string> = {
  "the CSS after the HTML": `${HTML}\n${CSS}`,
  "the CSS first": `${CSS}\n${HTML}`,
  "nothing between them": HTML.trim() + CSS.trim(),
  "all on one line": `${flat(HTML)} ${flat(CSS)}`,
  "the CSS in a <style>": `<style>\n${CSS}</style>\n${HTML}`,
  "a <style> that never ends": `<style>\n${CSS}\n${HTML}`,
  "a <style> with the HTML in it too": `<style>\n${CSS}\n${HTML}</style>`,
  "lines from Windows": `${HTML}\n${CSS}`.replaceAll("\n", "\r\n"),
  "spaces copied off a web page": `${HTML}\n${CSS}`.replaceAll(" ", "\u00a0"),
  "the names over them": `HTML:\n\n${HTML}\nCSS:\n\n${CSS}`,
  "the names and buttons of a chat": `html\nCopy\nEdit\n${HTML}\ncss\nCopy code\n${CSS}`,
  "file names": `index.html\n${HTML}\n**styles.css**\n${CSS}`,
  "steps": `### 1. HTML\n${HTML}\nStep 2: CSS (style.css)\n${CSS}`,
  "sentences over them": `Here’s the HTML:\n\n${HTML}\nAnd the CSS for it:\n\n${CSS}`,
  "the whole answer of a chat": `Sure! Put the \`<style>\` in the head {or not}:\n\n${FENCE}html\n${HTML}${FENCE}\n\nAnd the CSS:\n\n${FENCE}css\n${CSS}${FENCE}\n\nLet me know what you think!`,
  "an answer with file names": `${FENCE}index.html\n${HTML}${FENCE}\n${FENCE}styles.css\n${CSS}${FENCE}`,
  "an answer copied from the middle": `${HTML}${FENCE}\n\nAnd here it gets its looks:\n\n${FENCE}css\n${CSS}${FENCE}`,
}
for (const [name, code] of Object.entries(PASTES)) {
  test(`HTML and CSS are told apart: ${name}`, () => {
    expect(sorted(code)).toEqual(both)
  })
}

test("in any order, with JavaScript and words in between", () => {
  const pieces = { html: HTML, css: CSS, js: JS, words: "We pour good coffee.\n" }
  const orders = (left: string[]): string[][] => (left.length ? left.flatMap((one) => orders(left.filter((other) => other !== one)).map((rest) => [one, ...rest])) : [[]])
  for (const order of orders(Object.keys(pieces))) {
    const words = flat(
      order
        .filter((key) => key === "html" || key === "words")
        .map((key) => pieces[key as "html"])
        .join(" "),
    )
    expect(sorted(order.map((key) => pieces[key as "html"]).join("\n")), order.join()).toEqual({ html: words, css: both.css, js: true })
  }
})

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
    ".a::-webkit-scrollbar { top: 0 } summary::-webkit-details-marker { top: 0 } :-ms-input-placeholder { top: 0 }",
    "html, applet, big, center, H1, clipPath { margin: 0 }",
    `@import url("https://x.test/a.css"); @layer base, more; .a { top: 0 }`,
    "@media (400px<width<800px) { .a { top: 0 } } @keyframes a { from { top: 0 } 50% { top: 1px } }",
    `.a { background: url(data:image/svg+xml;utf8,<svg><path/></svg>) } .b { background: url("data:image/svg+xml,<svg>{}</svg>") }`,
    ".a { color: red; &:hover { top: 0 } .b { top: 0 } @media print { top: 0 } }",
    ".a { color red; top: 0 } .b {} .c { /* later */ }",
    "$ink: #111; @mixin a { top: 0 } .a { @include a; }",
  ]) {
    expect(css(code)).toBe(code)
  }
  // Notes in it, a brace too many, and one that's missing.
  expect(css("/* Cups */ .a { top: 0 } /* { */ } \n// more\n.b { top: 0 } /* end */")).toBe(".a { top: 0 } .b { top: 0 }")
  expect(css("// Cups\n.a { // red\n  color: red;\n}")).toBe(".a { color: red; }")
  expect(css(".a { top: 0 } .b { top: 0;")).toBe(".a { top: 0 } .b { top: 0;")
})

test("JavaScript is left out, not shown, however it starts", () => {
  for (const js of [
    `document.addEventListener("DOMContentLoaded", () => {\n  if (a < 2) { b() }\n\n  c()\n})`,
    `const nav = document.querySelector("nav")\nnav.classList.add("open")`,
    `let i = 0;\nfunction next() {\n  if (i) {\n    i++;\n  }\n}\nnext();`,
    `$(function() {\n  $(".a").hide();\n});`,
    `(function() {\n  "use strict";\n  var a = 1;\n})();`,
    `button.onclick = () => {\n  a.b = c.replace(/[({]/g, "")\n}`,
    `new Swiper(".a", {\n  loop: true,\n});\nAOS.init();\ngsap.to(".a", { x: 1 });`,
    `import { a } from "x"\nexport default function App() {\n  return a\n}`,
    `class Cup extends HTMLElement {\n  open(i) {\n    if (i) { this.a = \`<b>\${i.map((x) => \`<i>\${x}</i>\`)}</b>\` }\n  }\n}`,
    `{\n  "@context": "https://schema.org",\n  "name": "Wake"\n}`,
  ]) {
    for (const code of [`${HTML}\n${CSS}\n${js}`, `${HTML}\n${js}\n${CSS}`, `${js}\n${HTML}\n${CSS}`, `${HTML}\nCSS\n${CSS}\nJavaScript:\n${js}`, `${HTML}<script>${js}</script>\n${CSS}`, `${FENCE}html\n${HTML}${FENCE}\n${FENCE}css\n${CSS}${FENCE}\n${FENCE}js\n${js}\n${FENCE}`]) {
      expect(sorted(code), js).toEqual({ ...both, js: true })
    }
  }
})

test("words stay words", () => {
  for (const words of [
    "Hello {name}, welcome",
    "Menu { see below }",
    "Table { round: 8 seats }",
    "#coffee {see the menu}",
    "a cup of coffee; a table; a menu",
    "<p>Open the</p> window. We pour (a lot) there.",
    "<b>Corporate</b> function (up to 200 guests)",
    `<a href="/menu.pdf">document.pdf (2 MB)</a>`,
    "<p>let go; sip slow</p>",
    "@wakemobilecafe { follow }",
    "@media inquiries: hello@wake.test; bookings: hi@wake.test",
    "Let us bring the coffee.",
    "<li>CSS</li> HTML and CSS",
    "<ul> <li>\n HTML\n <b>90%</b></li> </ul>",
    "Two for $(5), {{ name }}, * {best}, #1 {in town}",
    "* {best}",
    "// About us",
    "~~~ Our menu ~~~",
    "<pre>.a { color: red }</pre> <p>Use <code>.a { color: red }</code></p>",
  ]) {
    expect(sorted(words)).toEqual({ html: flat(words), css: "", js: false })
  }
  // Between two rules too.
  expect(sorted(".a { top: 0 }\nMobile styles\n.b { top: 0 }\nHeader\n.c { top: 0 }")).toEqual({ html: "Mobile styles Header", css: ".a { top: 0 } .b { top: 0 } .c { top: 0 }", js: false })
})

test("a mistake in the code doesn't take the page with it", () => {
  const page = "<h2>Hi</h2> <p>Call (555) 010</p>"
  for (const code of [
    "/* Cups\n.a { top: 0 }",
    ".a { top: 0; /* Cups }",
    "<!-- Cups",
    ".a { background: url(a.jpg; }",
    ".a { width: calc(100% - 2px",
    ".a { top: 0",
    `<script src="https://x.test/a.js">`,
    `$(function() {\n  $(".a").hide();`,
    "const a = `x",
  ]) {
    expect(sorted(`${code}\n${page}`).html, code).toBe(page)
  }
  expect(sorted(`const a = 1; ${page}`).html).toBe(page)
})

test("no word goes missing while the CSS is still being typed", () => {
  for (let typed = 0; typed <= CSS.length; typed++) {
    expect(sorted(`${HTML}\n${CSS.slice(0, typed)}`).html, CSS.slice(0, typed)).toContain(both.html)
    expect(sorted(`${CSS.slice(0, typed)}\n${HTML}`).html, CSS.slice(0, typed)).toContain(both.html)
  }
})

test("the most a section takes is sorted while somebody types", () => {
  const most = (line: string) => `${line}\n`.repeat(Math.min(10_000, Math.floor(300_000 / (line.length + 1))))
  const long = [HTML.trim(), CSS.trim(), "a cup of coffee and a table", "a", "a,", "//", "html", "const a", ".a:not(", `<a "`, "<", "<style>", "<!--", "<pre>", "/*", ".a {", "`${", "```", ".a{b:c}".repeat(500)].map(most)
  // Read in every possible way, a few lines like these took half a minute.
  long.push(`.a {\n${"  /* top: 0; */\n".repeat(40)}  co\n}`, `${"            // y: 20,\n".repeat(40)}  co`)
  for (const code of long) {
    const start = performance.now()
    sortCode(code)
    expect(performance.now() - start, code.slice(0, 40)).toBeLessThan(1_000)
  }
})
