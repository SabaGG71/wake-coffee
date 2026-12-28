import { expect, test } from "@playwright/test"
import { hasSample, isBlockType, templateOf } from "@/cms/blocks"
import {
  addSection,
  afterSave,
  change,
  copyOf,
  countUnsaved,
  discard,
  duplicateSection,
  moveSection,
  redo,
  removeSection,
  setColor,
  setField,
  showSection,
  startDraft,
  undo,
  unsaved,
  valueOf,
  withChanges,
} from "@/cms/draft"
import { cleanFields } from "@/cms/normalize"
import { presetsFor } from "@/cms/presets"
import { itemsOf, sectionOf, type Rows } from "@/cms/rows"
import { cleanChanges } from "@/cms/save"
import type { Row } from "@/cms/types"
import { findPhoto } from "@/lib/assets"

// What "Edit on the page" does to the content before a save, and what a save
// lets through.

const PAGE = "page.aaaaaaaa"
const made: Rows = {
  [PAGE]: { name: "Weddings", slug: "weddings", status: "published", createdAt: "2026-12-01T00:00:00.000Z" },
  "header.aaaaaaaa": { title: "Weddings" },
}
const presets = (page: "home" | typeof PAGE) => presetsFor(made, page).flatMap((group) => group.presets)
const ids = (rows: Rows, page: "home" | typeof PAGE = "home") => itemsOf(rows, page).map((item) => item.id)
const statement: Row = { type: "statement", title: "Good morning.", body: "", mascot: false }

for (const page of ["home", PAGE] as const) {
  test(`every ready section for ${page} is whole, and saving it changes nothing`, () => {
    const all = presets(page)
    expect(all.length).toBeGreaterThan(30)
    expect(new Set(all.map((preset) => preset.label)).size, "two sections with one name").toBe(all.length)
    for (const { label, row } of all) {
      const { type, ...rest } = row
      if (!isBlockType(type)) throw new Error(`${label} is of an unknown type`)
      const fields = Object.fromEntries(Object.entries(rest).filter(([key]) => key !== "_colors"))
      expect(cleanFields(templateOf(type).fields, fields), label).toEqual(fields)
      for (const [, src, alt] of JSON.stringify(row).matchAll(/"src":"([^"]+)","alt":"([^"]*)"/g)) {
        expect(findPhoto(src), `${label}: ${src}`).not.toBeNull()
        expect(alt.length, `${label}: ${src}`).toBeGreaterThan(10)
      }
    }
  })
}

test("undo and redo take one step at a time, and typing in one field is one step", () => {
  const title = (draft: { rows: Rows }) => sectionOf(draft.rows, "home.gallery").title
  const typed = (text: string) => ({ "home.gallery": setField(valueOf({}, "home.gallery"), "title", text) })
  const start = startDraft({})
  let draft = change(start, typed("A"), "home.gallery:title", 1000)
  draft = change(draft, typed("Ab"), "home.gallery:title", 1400)
  draft = change(draft, typed("Abc"), "home.gallery:title", 5000)
  expect(draft.past).toHaveLength(2)

  expect(title(undo(draft))).toBe("Ab")
  expect(title(undo(undo(draft)))).toBe(title(start))
  expect(undo(undo(undo(draft)))).toEqual(undo(undo(draft)))
  expect(title(redo(redo(undo(undo(draft)))))).toBe("Abc")
  // Something new after Undo: there's nothing left to redo.
  expect(change(undo(draft), typed("New")).future).toEqual([])
  // Discard is a step too.
  expect(title(discard(draft))).toBe(title(start))
  expect(title(undo(discard(draft)))).toBe("Abc")
})

test("a click into a field and out again isn't a step", () => {
  const title = (value: string) => ({ "home.gallery": setField(valueOf({}, "home.gallery"), "title", value) })
  const start = change(startDraft({}), title("Typed"))
  expect(change(start, title("Typed"))).toBe(start)
  expect(change(start, {})).toBe(start)
  // The first section can't go higher.
  expect(change(start, moveSection(start.rows, "home", ids(start.rows)[0], -1))).toBe(start)
  // What could be redone still can.
  const back = undo(start)
  expect(change(back, title(sectionOf(back.rows, "home.gallery").title)).future).toHaveLength(1)
  // A color is a change.
  expect(change(start, { "home.gallery": setColor(valueOf(start.rows, "home.gallery"), "title", "#0a6b60") }).past).toHaveLength(2)
})

test("unsaved changes are counted the way a person would", () => {
  const start = startDraft({})
  const added = change(start, addSection({}, "home", statement, "home.family", false).changes)
  expect(countUnsaved(added)).toBe(1)
  expect(Object.keys(unsaved(added)).sort()).toEqual([ids(added.rows)[2], "layout.home"])
  expect(countUnsaved(undo(added))).toBe(0)
  expect(countUnsaved(change(start, moveSection({}, "home", "home.family", 1)))).toBe(1)
  expect(countUnsaved(change(start, showSection({}, "home", "home.family", false)))).toBe(1)
  // Typed, and typed back.
  const text = (value: string) => ({ "home.gallery": setField(valueOf({}, "home.gallery"), "title", value) })
  const there = change(start, text("Something else"))
  expect(countUnsaved(there)).toBe(1)
  expect(countUnsaved(change(there, text(sectionOf({}, "home.gallery").title)))).toBe(0)
})

test("what's typed during a save stays, and is still unsaved", () => {
  const row = (title: string) => ({ "home.gallery": setField(valueOf({}, "home.gallery"), "title", title) })
  const before = change(startDraft({}), row("Sent"))
  const sent = unsaved(before)
  const stored = cleanChanges({}, sent)
  const quiet = afterSave(before, before.rows, stored)
  expect(countUnsaved(quiet)).toBe(0)
  const typedOn = afterSave(change(before, row("Sent, and more")), before.rows, stored)
  expect(countUnsaved(typedOn)).toBe(1)
  expect(sectionOf(typedOn.rows, "home.gallery").title).toBe("Sent, and more")
  expect(sectionOf(typedOn.saved, "home.gallery").title).toBe("Sent")
})

test("sections are added, copied and moved where they were asked for", () => {
  const first = addSection({}, "home", statement, "home.hero", false)
  const rows = withChanges({}, first.changes)
  expect(ids(rows)[0]).toBe(first.id)
  const last = addSection(rows, "home", statement, null, true)
  expect(itemsOf(withChanges(rows, last.changes), "home").at(-1)).toEqual({ id: last.id, hidden: true })

  const copy = duplicateSection(rows, "home", "home.gallery")!
  const copied = withChanges(rows, copy.changes)
  expect(ids(copied).indexOf(copy.id)).toBe(ids(copied).indexOf("home.gallery") + 1)
  expect(copied[copy.id]).toMatchObject({ type: "home.gallery", page: "home", title: sectionOf({}, "home.gallery").title })
  // The quote box and the top of the page exist once.
  expect(duplicateSection(rows, "home", "home.quote")).toBeNull()
  expect(duplicateSection(rows, "home", "home.hero")).toBeNull()
  expect(moveSection(rows, "home", first.id, -1)).toEqual({})
})

test("a copy of a section with parts takes them along, with the colors of their lines", () => {
  const rows: Rows = {
    "menu.classics": { title: "Our classics", _colors: { title: "gold" } },
    "menu.tea": { title: "Our tea", _colors: { title: "#e85d75" } },
  }
  const copy = copyOf(rows, "menu.classics")!
  expect(copy).toMatchObject({ type: "menu.classics", title: "Our classics", tea: { title: "Our tea" }, _colors: { title: "gold", "tea.title": "#e85d75" } })
  expect(cleanChanges(made, { "block.11111111": { ...copy, page: PAGE } })["block.11111111"]).toMatchObject({ _colors: copy._colors })
})

test("buttons that jumped to a deleted section go to the quote form", () => {
  const rows: Rows = {
    ...made,
    "block.11111111": { type: "statement", page: PAGE, title: "Here" },
    "block.22222222": { type: "cta", page: PAGE, title: "Go", buttonLink: "block.11111111" },
  }
  const changes = removeSection(rows, PAGE, "block.11111111")
  expect(changes["block.11111111"]).toBeNull()
  expect(changes["block.22222222"]).toMatchObject({ buttonLink: "#quote" })
  expect(ids(withChanges(rows, changes), PAGE)).toEqual(["block.22222222"])
})

test("the color of a line stays with it when its list changes", () => {
  const items = ["One", "Two", "Three"].map((title) => ({ title, line: "" }))
  const row = setColor({ type: "cards", items }, "items.1.title", "gold")
  const colors = (next: Row) => next._colors
  expect(colors(setField(row, "items", [items[1], items[0], items[2]]))).toEqual({ "items.0.title": "gold" })
  expect(colors(setField(row, "items", [items[1], items[2]]))).toEqual({ "items.0.title": "gold" })
  expect(colors(setField(row, "items", [items[0], items[2]]))).toEqual({})
  expect(colors(setField(row, "items", [items[0], { ...items[1], line: "More" }, items[2]]))).toEqual({ "items.1.title": "gold" })
  expect(colors(setColor(row, "items.1.title", null))).toEqual({})
})

test("a save only stores what the editor offers", () => {
  const save = (changes: unknown, stored: Rows = made) => cleanChanges(stored, changes)
  const block = "block.11111111"
  expect(() => save(null)).toThrow("Nothing to save.")
  expect(() => save({ "home.nothing": {} })).toThrow("doesn’t exist")
  expect(() => save({ "home.gallery": null })).toThrow("Built-in ones can be hidden.")
  expect(() => save({ [block]: { type: "script", page: PAGE } })).toThrow("doesn’t exist")
  expect(() => save({ [block]: { ...statement, page: "page.bbbbbbbb" } })).toThrow("That page was deleted.")
  expect(() => save({ "layout.page.bbbbbbbb": { items: [] } })).toThrow("That page was deleted.")
  expect(() => save({ "header.aaaaaaaa": { title: " " } })).toThrow("it needs a heading")
  expect(() => save({ [PAGE]: { status: "draft" } })).toThrow("doesn’t exist")

  // An added section keeps its type and page, and an order names only what's there.
  const stored = withChanges(made, { [block]: { ...statement, page: PAGE } })
  const saved = save({ [block]: { type: "cta", page: "home", title: "New", evil: "<script>" }, [`layout.${PAGE}`]: { items: [{ id: "block.99999999" }, { id: block }] } }, stored)
  expect(saved[block]).toMatchObject({ type: "statement", page: PAGE, title: "New" })
  expect(saved[block]).not.toHaveProperty("evil")
  expect(saved[`layout.${PAGE}`]).toEqual({ items: [{ id: block }] })
})

test("the client hears about example text in what they add", () => {
  const sampled = presets(PAGE).filter(({ row }) => hasSample(row)).map(({ label }) => label)
  expect(sampled).toContain("Text and photo")
  // What's already the site's own is ready to go live as it is.
  for (const label of ["Big quotes", "Numbered steps", "Questions and answers", "Packages", "Photos all the same size"]) expect(sampled).not.toContain(label)
})
