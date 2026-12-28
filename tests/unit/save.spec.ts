import { expect, test } from "@playwright/test"
import {
  addSection,
  afterSave,
  change,
  countUnsaved,
  differing,
  discard,
  duplicateSection,
  edited,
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
  type Changes,
  type Draft,
} from "@/cms/draft"
import { layoutKey, mergeOrder, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { itemsOf, sectionOf, type Rows } from "@/cms/rows"
import { cleanChanges } from "@/cms/save"
import type { SectionKey } from "@/cms/sections"
import type { Row } from "@/cms/types"
import { getAt } from "@/cms/visual"

// What a save leaves in the database, also when somebody else saved something
// after the editor was opened.

const PAGE = "page.aaaaaaaa"
const made: Rows = {
  [PAGE]: { name: "Weddings", slug: "weddings", status: "published", createdAt: "2026-12-01T00:00:00.000Z" },
  "header.aaaaaaaa": { title: "Weddings" },
}
const statement: Row = { type: "statement", title: "Good morning.", body: "", mascot: false }

// The database, and any number of tabs with "Edit on the page" open on it.
function site(rows: Rows = made) {
  const database = { rows }
  const store = (sent: Changes) => {
    const stored = cleanChanges(database.rows, JSON.parse(JSON.stringify(sent)))
    database.rows = withChanges(database.rows, stored)
    return stored
  }
  const open = () => {
    const tab = {
      draft: startDraft(database.rows),
      do: (changes: Changes) => void (tab.draft = change(tab.draft, changes)),
      type: (key: string, field: string, value: unknown) => tab.do({ [key]: setField(valueOf(tab.draft.rows, key), field, value) }),
      step: (to: (draft: Draft) => Draft) => void (tab.draft = to(tab.draft)),
      save: () => {
        const sent = tab.draft.rows
        const stored = store(unsaved(tab.draft))
        tab.draft = afterSave(tab.draft, sent, stored)
        expect(unsaved(tab.draft), "still unsaved after a save").toEqual({})
      },
    }
    return tab
  }
  return { database, store, open, text: (key: SectionKey) => sectionOf(database.rows, key) as Row, order: (page: LayoutPage) => itemsOf(database.rows, page) }
}

test("a step back after a save can be saved too", () => {
  const { open, text, database } = site({})
  const original = { hero: text("home.hero").title, gallery: text("home.gallery").title }
  const tab = open()
  tab.type("home.hero", "title", "Coffee for your wedding")
  tab.save()
  expect(text("home.hero").title).toBe("Coffee for your wedding")

  tab.step(undo)
  expect(countUnsaved(tab.draft)).toBe(1)
  tab.type("home.gallery", "title", "From our weddings.")
  tab.save()
  expect(text("home.hero").title).toBe(original.hero)
  expect(text("home.gallery").title).toBe("From our weddings.")

  // The color of a line goes with it.
  tab.do({ "home.gallery": setColor(valueOf(tab.draft.rows, "home.gallery"), "title", "#0a6b60") })
  tab.save()
  expect(database.rows["home.gallery"]?._colors).toEqual({ title: "#0a6b60" })
  tab.step(undo)
  tab.step(undo)
  tab.save()
  expect(database.rows["home.gallery"]?._colors).toBeUndefined()
  expect(text("home.gallery").title).toBe(original.gallery)
})

test("two tabs don't put each other's text back", () => {
  const { open, store, text, database } = site({})
  const now = () => ({ title: text("home.packages").title, price: getAt(text("home.packages"), "packages.0.startingAt") })
  const [a, b] = [open(), open()]
  b.type("home.packages", "packages.0.startingAt", "$1,450")
  b.save()
  a.type("home.packages", "title", "Our packages")
  a.save()
  expect(now()).toEqual({ title: "Our packages", price: "$1,450" })

  // Neither does a step back.
  b.type("home.packages", "packages.0.startingAt", "$1,500")
  b.save()
  a.step(undo)
  a.save()
  expect(now()).toEqual({ title: valueOf({}, "home.packages").title, price: "$1,500" })

  // A section's own screen sends the same.
  const opened = valueOf(database.rows, "home.packages")
  a.type("home.packages", "show", false)
  a.save()
  store({ "home.packages": edited(opened, { ...opened, title: "Pick yours" }) })
  expect(text("home.packages")).toMatchObject({ title: "Pick yours", show: false })

  // "Reset to original" in one tab isn't undone by the other.
  database.rows = withChanges(database.rows, { "home.packages": null })
  b.type("home.packages", "title", "Our three carts")
  b.save()
  expect(now()).toEqual({ title: "Our three carts", price: "" })
})

test("an order saved in one tab keeps what was added, hidden or shown in another", () => {
  const { open, order, store, database } = site({})
  const [a, b] = [open(), open()]
  const added = addSection(b.draft.rows, "home", statement, "home.family", false)
  b.do(added.changes)
  b.do(showSection(b.draft.rows, "home", "home.gallery", false))
  b.save()
  a.do(moveSection(a.draft.rows, "home", "home.how", 1))
  a.save()
  const ids = order("home").map(({ id }) => id)
  expect(order("home").filter(({ hidden }) => hidden)).toEqual([{ id: "home.gallery", hidden: true }])
  expect(ids.indexOf(added.id)).toBe(ids.indexOf("home.family") + 1)
  expect(ids.indexOf("home.how")).toBe(ids.indexOf("home.area") + 1)

  // Deleted in one tab, typed in in the other: it comes back hidden, with the text.
  const c = open()
  b.do(removeSection(b.draft.rows, "home", added.id))
  b.save()
  expect(database.rows[added.id]).toBeUndefined()
  c.type(added.id, "title", "Still here.")
  c.save()
  expect(database.rows[added.id]).toMatchObject({ type: "statement", page: "home", title: "Still here." })
  expect(order("home").find(({ id }) => id === added.id)).toEqual({ id: added.id, hidden: true })

  // Nonsense changes nothing.
  const before = order("home")
  store({ [layoutKey("home")]: { items: [null, 7, { id: 7 }], was: [null, {}, { id: "home.hero" }] } })
  expect(order("home")).toEqual(before)
})

// The same numbers every time, so a failure can be looked at again.
function dice(seed: number) {
  const next = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000)
  return { next, pick: <T,>(from: readonly T[]) => from[Math.floor(next() * from.length)] }
}

test("two orders put together: every change counts, and nothing is lost", () => {
  const { next, pick } = dice(1)
  const mix = (from: LayoutItem[], own: string) => {
    let items = from.map((item) => ({ ...item }))
    for (let i = Math.floor(next() * 4); i > 0; i--) {
      const at = Math.floor(next() * items.length)
      const act = pick(["move", "toggle", "add", "remove"])
      if (act === "move") items.splice(Math.floor(next() * items.length), 0, ...items.splice(at, 1))
      if (act === "toggle") items = items.map((item, j) => (j !== at ? item : item.hidden ? { id: item.id } : { id: item.id, hidden: true }))
      if (act === "add") items.splice(at, 0, { id: `${own}${i}` })
      if (act === "remove" && items.length > 2) items.splice(at, 1)
    }
    return items
  }
  const has = (items: LayoutItem[], id: string) => items.some((item) => item.id === id)
  const hidden = (items: LayoutItem[], id: string) => Boolean(items.find((item) => item.id === id)?.hidden)
  const equal = (a: LayoutItem[], b: LayoutItem[]) => JSON.stringify(a) === JSON.stringify(b)
  const wrong: unknown[] = []
  for (let round = 0; round < 5000; round++) {
    const was = mix([{ id: "1" }, { id: "2" }, { id: "3", hidden: true }, { id: "4" }, { id: "5" }], "w")
    const [mine, stored] = [mix(was, "m"), mix(was, "s")]
    const out = mergeOrder(was, mine, stored)
    const check = (what: string, right: boolean) => right || wrong.push({ what, was, mine, stored, out })
    check("nobody else saved: as on the screen", equal(mergeOrder(was, mine, was), mine))
    check("nothing changed here: as stored", equal(mergeOrder(was, was, stored), stored))
    for (const id of new Set([...was, ...mine, ...stored].map((item) => item.id))) {
      const [w, m, s] = [has(was, id), has(mine, id), has(stored, id)]
      if (w && !m) check(`${id} was taken out here`, !has(out, id))
      if ((m && !w) || (s && !w) || (m && s)) check(`${id} is there once`, out.filter((item) => item.id === id).length === 1)
      if (m && s && w) check(`${id} is shown or hidden`, hidden(out, id) === (hidden(mine, id) !== hidden(was, id) ? hidden(mine, id) : hidden(stored, id)))
    }
  }
  expect(wrong.slice(0, 3)).toEqual([])
})

// Two tabs at a time, with everything "Edit on the page" can do in any order.
test("any two people can edit at the same time, and every save goes through", () => {
  const { next, pick } = dice(7)
  for (let round = 0; round < 60; round++) {
    const { database, open } = site()
    const tabs = [open(), open()].map((tab) => ({ tab, touched: new Set<string>() }))
    for (let i = 0; i < 50; i++) {
      const own = pick(tabs)
      const { tab, touched } = own
      const { rows } = tab.draft
      const page = pick(["home", "menu", PAGE] as const)
      const id = pick([...itemsOf(rows, page).map((item) => item.id), page === PAGE ? "header.aaaaaaaa" : "home.hero"])
      const act = pick(["type", "type", "type", "color", "add", "copy", "remove", "move", "show", "undo", "undo", "redo", "discard", "save", "save", "reload"])
      if (act === "type") tab.type(id, "title", `Typed ${i}`)
      if (act === "color") tab.do({ [id]: setColor(valueOf(rows, id), "title", pick(["gold", null])) })
      if (act === "add") tab.do(addSection(rows, page, statement, pick([null, id]), next() < 0.3).changes)
      if (act === "copy") tab.do(duplicateSection(rows, page, id)?.changes ?? {})
      if (act === "remove" && id.startsWith("block.")) tab.do(removeSection(rows, page, id))
      if (act === "move") tab.do(moveSection(rows, page, id, pick([-1, 1])))
      if (act === "show") tab.do(showSection(rows, page, id, next() < 0.5))
      // Steps only lead through what was done in this tab.
      const fields = (from: Rows, to: Rows) => differing(from, to).flatMap((key) => (edited(valueOf(from, key), valueOf(to, key))._changed as string[]).map((field) => `${key} ${field}`))
      if (/^(type|color|add|copy|remove|move|show)$/.test(act)) fields(rows, tab.draft.rows).forEach((field) => touched.add(field))
      if (act === "undo") tab.step(undo)
      if (act === "redo") tab.step(redo)
      if (act === "discard") tab.step(discard)
      if (act === "reload") Object.assign(own, { tab: open(), touched: new Set() })
      if (act === "save") {
        const before = database.rows
        const mine = fields(tab.draft.saved, tab.draft.rows)
        expect(mine.filter((field) => !touched.has(field)), "changed without being touched").toEqual([])
        tab.save()
        expect(fields(before, database.rows).filter((field) => !mine.includes(field) && !field.startsWith("layout.")), "saved without being changed here").toEqual([])
        // What was changed here is on the site.
        for (const [key, row] of Object.entries(tab.draft.rows)) {
          for (const field of mine.filter((name) => name.startsWith(`${key} `)).map((name) => name.slice(key.length + 1))) {
            if (field !== "items") expect(valueOf(database.rows, key)[field], `${key} ${field}`).toEqual(valueOf({ [key]: row }, key)[field])
          }
        }
      }
    }
  }
})
