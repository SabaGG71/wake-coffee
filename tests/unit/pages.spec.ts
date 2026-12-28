import { expect, test } from "@playwright/test"
import { COPIED, PAGE_HEADER, hasSample, isBlockType, templateOf } from "@/cms/blocks"
import { layoutOf, normalizeLayout } from "@/cms/layout"
import { cleanFields } from "@/cms/normalize"
import { DESCRIPTION_MAX, checkBeforePublish, pageDescription, toPageInfo } from "@/cms/pages"
import { siteOf, type Rows } from "@/cms/rows"
import { pageSchema, schemaJson } from "@/cms/schema"
import { STARTERS, buildPage, copyPage, isStarter } from "@/cms/starters"
import { JsonLd } from "@/components/json-ld"
import { MenuJsonLd } from "@/components/menu/menu-json-ld"
import { siteNav } from "@/content/site"
import { findPhoto } from "@/lib/assets"

const input = { name: "Office coffee", slug: "office-coffee" }
const store = (rows: { key: string; data: Record<string, unknown> }[]) => Object.fromEntries(rows.map((row) => [row.key, row.data]))
const info = (data: Record<string, unknown> = {}) => toPageInfo("page.aaaaaaaa", { ...input, ...data })
const header = { title: "Office coffee", titleAccent: "in Wall", intro: "Espresso for the whole office.", photo: { src: "", alt: "" } }

for (const starter of Object.keys(STARTERS).filter(isStarter)) {
  test(`the "${starter}" layout holds up`, () => {
    const { page, rows } = buildPage(starter, input, "Monmouth & Ocean County")
    const stored = store(rows)
    const blocks = rows.filter((row) => row.key.startsWith("block."))
    const top = stored[page.replace("page.", "header.")]

    expect(toPageInfo(page, stored[page])).toMatchObject({ ...input, status: "draft", title: "", footer: false })
    expect(normalizeLayout(page, stored[`layout.${page}`].items, blocks.map((row) => row.key))).toEqual(blocks.map((row) => ({ id: row.key })))
    // Saving a section unchanged keeps every word and photo of it.
    expect(cleanFields(PAGE_HEADER.fields, { ...PAGE_HEADER.defaults, ...top })).toEqual({ ...PAGE_HEADER.defaults, ...top })
    for (const { data } of blocks) {
      const { type, page: on, ...fields } = data
      if (!isBlockType(type)) throw new Error(`Unknown section type: ${type}`)
      expect(on).toBe(page)
      expect(cleanFields(templateOf(type).fields, fields)).toEqual(fields)
    }
    // Every photo is there, and says what it shows.
    for (const [, src, alt] of JSON.stringify(rows).matchAll(/"src":"([^"]+)","alt":"([^"]*)"/g)) {
      expect(findPhoto(src), src).not.toBeNull()
      expect(alt.length, src).toBeGreaterThan(10)
    }
    // The client is told about example text.
    expect(hasSample(top)).toBe(true)
  })
}

test("a hidden section takes its links and its details for Google along", () => {
  const links = (rows: Rows) => siteNav(siteOf(rows).home).map((item) => item.label)
  const google = (part: typeof JsonLd, rows: Rows) => schemaJson(part({ rows }).props.data)
  const hide = (page: string, ...ids: string[]) => ({ [`layout.${page}`]: { items: ids.map((id) => ({ id, hidden: true })) } })

  expect(links({})).toEqual(["Packages", "Menu", "Events", "Service area"])
  expect(links(hide("home", "home.events", "home.area"))).toEqual(["Packages", "Menu"])
  // Hidden on the page, or switched off in the section itself.
  for (const rows of [hide("home", "home.packages"), { "home.packages": { show: false } }]) {
    expect(links(rows)).toEqual(["Menu", "Events", "Service area"])
    expect(google(JsonLd, rows)).not.toContain("OfferCatalog")
  }
  expect(google(JsonLd, {})).toContain("OfferCatalog")

  const drinks = { "menu.tea": { drinks: [{ name: "Hidden tea" }] }, "menu.seasonal": { drinks: [{ name: "Winter latte" }] } }
  expect(google(MenuJsonLd, drinks)).toMatch(/Hidden tea[^]*Winter latte/)
  // The teas are part of "Classics and tea".
  expect(google(MenuJsonLd, { ...drinks, ...hide("menu", "menu.classics") })).not.toContain("Hidden tea")
  expect(google(MenuJsonLd, { ...drinks, ...hide("menu", "menu.classics") })).toContain("Winter latte")
})

test("a copy shares nothing with the first page but its content", () => {
  const { page, rows } = buildPage("service", input, "")
  const stored = store(rows)
  const items = stored[`layout.${page}`].items as { id: string; hidden?: boolean }[]
  items[1].hidden = true
  Object.assign(stored[page], { status: "published", title: "Google title", footer: true, _previous: ["old"], kind: "general" })

  const copy = copyPage(stored, page, { name: "Office lunch", slug: "office-lunch" })!
  const copied = store(copy.rows)
  expect(Object.keys(copied).filter((key) => key in stored)).toEqual([])
  expect(toPageInfo(copy.page, copied[copy.page])).toMatchObject({ name: "Office lunch", slug: "office-lunch", status: "draft", title: "", footer: false, previous: [], kind: "general" })
  expect(copied[copy.page.replace("page.", "header.")].title).toBe("Office lunch")
  const words = (from: Record<string, Record<string, unknown>>, of: string) =>
    (from[`layout.${of}`].items as typeof items).map(({ id, hidden }) => ({ ...from[id], page: "", hidden }))
  expect(words(copied, copy.page)).toEqual(words(stored, page))
  expect(copyPage(stored, "page.00000000", input)).toBeNull()
})

for (const source of ["home", "menu", "quote"] as const) {
  test(`a copy of the ${source} page has everything on it, as sections of its own`, () => {
    const { page, rows } = copyPage({}, source, { name: "Office lunch", slug: "office-lunch" }, "Wall")!
    const copied = store(rows)
    const items = copied[`layout.${page}`].items as { id: string }[]
    // In the same order. The quote form comes by itself at the end.
    expect(items.map(({ id }) => copied[id].type)).toEqual(layoutOf(source).items.filter((id) => id !== "home.quote"))
    for (const { id } of items) {
      const { type, page: on, ...fields } = copied[id]
      if (!isBlockType(type)) throw new Error(`Unknown section type: ${type}`)
      expect(COPIED).toContain(type)
      expect(on).toBe(page)
      expect(cleanFields(templateOf(type).fields, fields)).toEqual(fields)
    }
    const top = { ...PAGE_HEADER.defaults, ...copied[page.replace("page.", "header.")] }
    expect(top).toMatchObject({ title: "Office lunch", titleAccent: "in Wall" })
    expect(cleanFields(PAGE_HEADER.fields, top)).toMatchObject({ intro: top.intro, photo: top.photo, design: top.design, button: top.button })
    expect(toPageInfo(page, copied[page])).toMatchObject({ name: "Office lunch", status: "draft", footer: false })
  })
}

test("buttons on a copied page stay on that page", () => {
  const stored = {
    "layout.home": { items: [{ id: "home.packages" }, { id: "block.11111111" }, { id: "block.22222222", hidden: true }] },
    "block.11111111": { type: "cta", page: "home", title: "One", buttonLink: "block.22222222" },
    "block.22222222": { type: "cta", page: "home", title: "Two", buttonLink: "/quote" },
  }
  const { page, rows } = copyPage(stored, "home", input)!
  const copied = store(rows)
  const [packages, one, two] = copied[`layout.${page}`].items as { id: string; hidden?: boolean }[]
  expect(copied[one.id]).toMatchObject({ title: "One", buttonLink: two.id })
  expect(copied[two.id]).toMatchObject({ title: "Two", buttonLink: "#quote" })
  expect(two.hidden).toBe(true)
  expect(copied[page.replace("page.", "header.")]).toMatchObject({ second: "See the packages", secondLink: packages.id })

  // Packages that are switched off on the site stay off on the copy.
  const off = copyPage({ "home.packages": { show: false } }, "home", input)!
  const layout = store(off.rows)[`layout.${off.page}`].items as { id: string; hidden?: boolean }[]
  expect(layout.filter((item) => item.hidden).map((item) => store(off.rows)[item.id].type)).toEqual(["home.packages"])
  expect(store(off.rows)[off.page.replace("page.", "header.")].second).toBe("")
})

test("Google's description is the client's, or whole sentences from the page", () => {
  expect(pageDescription(info({ description: " Mine. " }), "The page.")).toBe("Mine.")
  expect(pageDescription(info(), "Short and sweet.")).toBe("Short and sweet.")
  const long = pageDescription(info(), `${"Coffee for everyone at work. ".repeat(4)}${"And then some more words ".repeat(5)}`)
  expect(long).toBe("Coffee for everyone at work. ".repeat(4).trim())
  const endless = pageDescription(info(), "coffee ".repeat(60))
  expect(endless.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
  expect(endless).toMatch(/coffee$/)
})

test("a page without a heading or an address can't be published", () => {
  expect(checkBeforePublish(info({ slug: "" }), header, []).problem).toContain("web address")
  expect(checkBeforePublish(info(), { ...header, title: " ", titleAccent: "" }, []).problem).toContain("heading")
  const ready = info({ title: "Office coffee in Wall", description: "Espresso for the office." })
  expect(checkBeforePublish(ready, header, [])).toEqual({ problem: null, notes: [] })
  expect(checkBeforePublish(ready, header, ["Text and photo"]).notes).toEqual(["Example text is still in “Text and photo”."])
})

test("what Google reads about a page is complete and can't break out of its tag", () => {
  const nodes = (kind: string, questions: { question: string; answer: string }[]) =>
    pageSchema(info({ kind }), header, questions, "+1-848-200-2132")["@graph"] as Record<string, unknown>[]
  expect(nodes("service", []).map((node) => node["@type"])).toEqual(["WebPage", "BreadcrumbList", "Service"])
  // A question without an answer isn't offered to Google.
  const general = nodes("general", [{ question: "Do you travel?", answer: "" }, { question: "Power?", answer: "One outlet." }])
  expect(general.map((node) => node["@type"])).toEqual(["WebPage", "BreadcrumbList", "FAQPage"])
  expect(general[2].mainEntity).toHaveLength(1)
  expect(schemaJson({ name: "</script><script>alert(1)" })).not.toContain("<")
})
