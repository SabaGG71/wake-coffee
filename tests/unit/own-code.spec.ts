import { expect, test } from "@playwright/test"
import { cleanField } from "@/cms/normalize"
import { notesOn, ownCode, tooMuch } from "@/cms/own-code"

// A section from the client's own HTML and CSS: what gets on the page.

const html = (code: string) => ownCode(code, "[data-own]").html
const css = (code: string) => ownCode(code, "[data-own]").css.replace(/\s+/g, " ").trim()

test("nothing in the HTML can run code", () => {
  expect(html(`<p>Hi</p><script>alert(1)</script>`)).toBe("<p>Hi</p>")
  expect(html(`<SCRIPT SRC=//x.test/x.js></SCRIPT><p>Hi</p>`)).toBe("<p>Hi</p>")
  expect(html(`<img src="/photos/a.webp" alt="A cart" onerror="alert(1)">`)).toBe(`<img loading="lazy" decoding="async" src="/photos/a.webp" alt="A cart" />`)
  expect(html(`<a href="javascript:alert(1)">x</a><a href=" java\nscript:alert(1)">y</a>`)).toBe("<a>x</a><a>y</a>")
  expect(html(`<svg onload="alert(1)"><animate onbegin="alert(1)"/><a href="javascript:alert(1)"><path d="M0 0"/></a></svg>`)).toBe(`<svg><a><path d="M0 0"></path></a></svg>`)
  expect(html(`<iframe src="javascript:alert(1)" srcdoc="<script>alert(1)</script>"></iframe>`)).not.toMatch(/javascript|srcdoc|alert/)
  expect(html(`<form action="javascript:alert(1)"><button formaction="javascript:alert(1)">Go</button></form>`)).toBe("<form><button>Go</button></form>")
  expect(html(`<object data="x.swf"><embed src="x.swf"></object><base href="https://x.test"><meta http-equiv="refresh" content="0;url=https://x.test"><p>Hi</p>`)).toBe("<p>Hi</p>")
})

test("ordinary HTML stays as it was written", () => {
  const kept = `<section class="offer" id="offer" style="padding: 2rem"><h2>Free <em>cold brew</em></h2><ul><li>One</li></ul><a href="#quote">Quote</a> <a href="tel:+18482002132">Call</a></section>`
  expect(html(kept)).toBe(kept)
  expect(html(`<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M4 4h16" stroke="currentColor"></path></svg>`)).toBe(
    `<svg viewbox="0 0 24 24" fill="none" stroke-width="2"><path d="M4 4h16" stroke="currentColor"></path></svg>`,
  )
  expect(html(`<select name="n" required><option value="">Pick one</option></select>`)).toBe(`<select name="n" required><option value>Pick one</option></select>`)
  // Made for React.
  expect(html(`<div className="card" id="x">Hi</div>`)).toBe(`<div class="card" id="x">Hi</div>`)
  expect(html(`<iframe src="https://www.youtube.com/embed/x" allowfullscreen></iframe>`)).toMatch(/^<iframe loading="lazy" src="https:\/\/www\.youtube\.com\/embed\/x" allowfullscreen sandbox="[^"]*"><\/iframe>$/)
})

test("broken HTML can't break the page around it", () => {
  expect(html(`<div><p>One<b>two`)).toBe("<div><p>One<b>two</b></p></div>")
  expect(html(`</div></section></main><p>Hi</p>`)).toBe("<p>Hi</p>")
  expect(html(`<p>Hi</p><!-- <script> --><p data-cms="home.hero:title" data-layout-item="x">Bye</p>`)).toBe("<p>Hi</p><p>Bye</p>")
})

test("a whole page pasted in gives its body, and its styles count", () => {
  const { html, css } = ownCode(`<!doctype html><html><head><title>Offer</title><style>.a{color:red}</style></head><body><p class="a">Hi</p></body></html>`, "[data-own]")
  expect(html.trim()).toBe(`<p class="a">Hi</p>`)
  expect(css.replace(/\s+/g, "")).toBe("[data-own].a{color:red}")
})

test("the CSS only reaches its own section", () => {
  expect(css("h2, .a > p, a:is(.b, .c) { color: red }")).toBe("[data-own] h2, [data-own] .a > p, [data-own] a:is(.b, .c) { color: red }")
  expect(css("body { margin: 0 } html, :root { --x: 1 } html body .a { top: 0 } body.dark .a { top: 1px } body-guard { top: 2px }")).toBe(
    "[data-own] { margin: 0 } [data-own], [data-own] { --x: 1 } [data-own] .a { top: 0 } [data-own].dark .a { top: 1px } [data-own] body-guard { top: 2px }",
  )
  expect(css("@media (width < 40rem) { .a { color: red } }")).toBe("@media (width < 40rem) { [data-own] .a { color: red } }")
  expect(css(".a { color: red; &:hover { color: blue } .b { color: green } }")).toBe("[data-own] .a { color: red; &:hover { color: blue } .b { color: green } }")
  expect(css("@import url(https://x.test/a.css); @charset 'utf-8'; .a { top: 0 }")).toBe("[data-own] .a { top: 0 }")
  expect(css("$ink: #111; .a { top: 0 } $gap: 1rem; .b { top: 0 }")).toBe("[data-own] .a { top: 0 } [data-own] .b { top: 0 }")
  expect(css(`<style media="print">.a { top: 0 }</style>`)).toBe("@media print { [data-own] .a { top: 0 } }")
})

test("its animations don't take over the ones of the site", () => {
  expect(css("@keyframes ticker { from { top: 0 } 50% { top: 1px } } .a { animation: ticker 2s linear infinite }")).toBe(
    "@keyframes ticker-data-own { from { top: 0 } 50% { top: 1px } } [data-own] .a { animation: ticker-data-own 2s linear infinite }",
  )
})

test("CSS that isn't finished doesn't take the rest with it", () => {
  expect(css(".a { color: red } .b { color:")).toContain("[data-own] .a { color: red }")
  expect(css("<style>} .a { color: red }</style>")).toContain("[data-own] .a { color: red }")
  expect(css("<style>.a { color: red</style><style>.b { color: blue }</style>")).toContain("[data-own] .b { color: blue }")
  expect(css(`.a::after { content: "</style><script>alert(1)</script>" }`)).not.toContain("</")
})

test("it's the same every time: nothing random in it, and no clock", () => {
  // Next can't build a page ahead of time with either of them on it.
  const { random } = Math
  const { now } = Date
  Math.random = Date.now = () => {
    throw new Error("not while a page is built")
  }
  let drawn
  try {
    drawn = ownCode(`<style>.a { top: 0 } /*# sourceMappingURL=package.json.map */</style><p class="a" style="color: red">Hi</p>\n.b { top: 0 }`, "[data-own]")
  } finally {
    Math.random = random
    Date.now = now
  }
  expect(drawn.css).toContain("[data-own] .b { top: 0 }")
})

test("the editor says what won't be there, or is still missing", () => {
  const says = (code: string) => notesOn(code).join(" ")
  expect(says(`<p>Hi</p>`)).toBe("")
  expect(says(`<p>Only on Mondays = less</p>`)).toBe("")
  expect(says(`<button onclick="go()">Hi</button>`)).toContain("JavaScript")
  expect(says(`<script src="x.js"></script>`)).toContain("JavaScript")
  expect(says(`<p>Hi</p>\nconst a = document.querySelector("p")`)).toContain("JavaScript")
  expect(says(`<link rel="stylesheet" href="x.css">`)).toContain("style files")
  expect(says(`<p class="a">Hi</p>`)).toContain("no CSS in here yet")
  expect(says(".a { color: red }")).toContain("no HTML in here yet")
  expect(says(`<p class="a">Hi</p>\n$ink: #111;\n.a { color: $ink }`)).toContain("Sass")
  expect(says(`<p class="a">Hi</p>\n.a { color: red }`)).toBe("")
  expect(says("")).toBe("")
})

test("a section takes up to 10,000 lines, and more is turned down instead of cut", () => {
  expect(tooMuch("<p>Hi</p>\n".repeat(9_999))).toBe("")
  expect(tooMuch("<p>Hi</p>\n".repeat(12_000))).toContain("12,001 lines")
  expect(tooMuch(`<img src="data:image/png;base64,${"A".repeat(400_000)}">`)).toContain("Add a photo")
  const field = { type: "code", key: "html", label: "HTML and CSS" } as const
  expect(cleanField(field, "<p>Hi</p>\r\n.a { top: 0 }")).toBe("<p>Hi</p>\n.a { top: 0 }")
  expect(() => cleanField(field, "\n".repeat(10_000))).toThrow("10,001 lines")
})
