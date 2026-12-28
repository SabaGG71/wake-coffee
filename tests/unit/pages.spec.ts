import { expect, test } from "@playwright/test"
import { BLOCK_TYPES, PAGE_HEADER, hasSample, isBlockType } from "@/cms/blocks"
import { normalizeLayout } from "@/cms/layout"
import { cleanFields } from "@/cms/normalize"
import { DESCRIPTION_MAX, checkBeforePublish, pageDescription, toPageInfo } from "@/cms/pages"
import { pageSchema, schemaJson } from "@/cms/schema"
import { STARTERS, buildPage, copyPage, isStarter } from "@/cms/starters"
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
    expect(cleanFields(PAGE_HEADER.fields, top)).toEqual(top)
    for (const { data } of blocks) {
      const { type, page: on, ...fields } = data
      if (!isBlockType(type)) throw new Error(`Unknown section type: ${type}`)
      expect(on).toBe(page)
      expect(cleanFields(BLOCK_TYPES[type].fields, fields)).toEqual(fields)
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
