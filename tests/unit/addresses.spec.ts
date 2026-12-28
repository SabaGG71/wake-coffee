import { expect, test } from "@playwright/test"
import robots from "@/app/robots"
import { insideEditor } from "@/cms/auth"
import { freeSlug, pageSlugProblem, previousPageSlugs, previousSlugs, resolveHref, slugProblem, slugify } from "@/cms/paths"

const builtIn = { menu: "our-menu", quote: "quote" }
const weddings = { key: "page.aaaaaaaa", name: "Weddings", slug: "weddings" } as const

test("a name becomes a clean address", () => {
  expect(slugify("  Café & Bar: Weddings!  ")).toBe("cafe-and-bar-weddings")
  expect(slugify("x".repeat(59) + " y")).toHaveLength(59)
  expect(slugify("!!!")).toBe("")
})

test("an address that can't be used says why", () => {
  expect(pageSlugProblem("office-coffee", null, [weddings], builtIn)).toBeNull()
  expect(pageSlugProblem("", null, [], builtIn)).toContain("Type an address")
  expect(pageSlugProblem("sitemap", null, [], builtIn)).toContain("taken by the site itself")
  // The menu page keeps "/menu" even after it moves to another address.
  for (const slug of ["our-menu", "menu"]) expect(pageSlugProblem(slug, null, [], builtIn)).toContain("opens the menu page")
  expect(pageSlugProblem("weddings", null, [weddings], builtIn)).toContain("“Weddings”")
  expect(pageSlugProblem("weddings", weddings.key, [weddings], builtIn)).toBeNull()
  expect(slugProblem({ menu: "weddings", quote: "quote" }, [weddings])).toContain("“Weddings”")
  expect(slugProblem({ menu: "food", quote: "food" }, [])).toContain("share one address")
})

test("a taken name gets the next free number", () => {
  expect(freeSlug("Weddings", [weddings], builtIn)).toBe("weddings-2")
  expect(freeSlug("Menu", [], builtIn)).toBe("menu-2")
  expect(freeSlug("!!!", [], builtIn)).toBe("new-page")
})

test("links follow a page to its address, or go to the quote page when it's gone", () => {
  const paths = { menu: "/our-menu", quote: "/quote", "page.aaaaaaaa": "/weddings" }
  expect(resolveHref("/menu#tea", paths)).toBe("/our-menu#tea")
  expect(resolveHref("/menus", paths)).toBe("/menus")
  expect(resolveHref("page.aaaaaaaa#quote", paths)).toBe("/weddings#quote")
  expect(resolveHref("page.bbbbbbbb", paths)).toBe("/quote")
  expect(resolveHref("#quote", paths)).toBe("#quote")
  expect(resolveHref("https://example.com/menu", paths)).toBe("https://example.com/menu")
})

test("signing in leads to the editor, whatever the link to it says", () => {
  for (const path of ["/admin", "/admin/edit/home.hero", "/admin/pages/page.1a2b3c4d/settings"]) expect(insideEditor(path)).toBe(path)
  for (const path of ["https://x.test", "//x.test/admin", "/admin/..//x.test/admin/login", "/admin//x.test", "/admin/../menu", "/admin/login", "/administrator", null]) {
    expect(insideEditor(path)).toBe("/admin")
  }
})

test("Google stays out of the editor, and of nothing else", () => {
  const { disallow } = robots().rules as { disallow: string[] }
  // The way Google reads the lines: "$" is the end of the address.
  const closed = (path: string) => disallow.some((line) => (line.endsWith("$") ? path === line.slice(0, -1) : path.startsWith(line)))
  for (const path of ["/admin", "/admin/login", "/admin/pages/home"]) expect(closed(path)).toBe(true)
  for (const path of ["/", "/menu", "/administrative-professionals-day", "/admin-day-coffee"]) expect(closed(path)).toBe(false)
})

test("old addresses are kept, except one that's in use again", () => {
  expect(previousPageSlugs(["a", "b"], "c", "d")).toEqual(["a", "b", "c"])
  expect(previousPageSlugs(["a", "b"], "c", "a")).toEqual(["b", "c"])
  expect(previousPageSlugs([], "", "a")).toEqual([])
  expect(previousSlugs({ menu: "menu", quote: "quote" }, { menu: "food", quote: "menu" })).toEqual({ quote: ["quote"] })
})
