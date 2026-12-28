import { neon, neonConfig } from "@neondatabase/serverless"
import type { FrameLocator, Page } from "@playwright/test"
import { isBlockType, templateOf } from "@/cms/blocks"
import type { Row } from "@/cms/types"
import { fieldAt, getAt, parseMark } from "@/cms/visual"
import { expect, makePage, publish, slugOf, test, unique, type Made } from "./editor"

// Designs, ready sections and the steps back in "Edit on the page".

// Wide enough for the page to stay at full size with the panel open: Playwright
// misses what it clicks inside a scaled frame. People don't.
test.use({ viewport: { width: 1760, height: 960 } })

// The tests' own database (tests/local-db.mjs).
neonConfig.fetchEndpoint = "http://127.0.0.1:3211/sql"
const database = neon("postgresql://tests:tests@localhost/tests")

const frameOf = (page: Page) => page.frameLocator('iframe[title="The site, ready to edit"]')

async function openOnPage(page: Page, made: Made): Promise<FrameLocator> {
  await page.goto(`/admin/visual?page=/${made.key}`)
  await expect(frameOf(page).locator('h1 [data-cms-kind="text"]').first()).toBeVisible()
  return frameOf(page)
}

const save = async (page: Page, saved: string) => {
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByText(saved)).toBeVisible()
}
const LIVE = "Saved. It’s on the site now."
const DRAFT = "Saved. The page is still a draft."

// Every line of the page with what it's a field of, except what the editor adds.
const words = () =>
  [...document.querySelectorAll<HTMLElement>("main [data-cms]")].map((element) => {
    const copy = element.cloneNode(true) as HTMLElement
    copy.querySelectorAll(".cms-remove").forEach((button) => button.remove())
    return [element.dataset.cms!, copy.textContent ?? ""]
  })

test("a design and a background picked for the top show at once, and reach the site with Save", async ({ page, visitor }) => {
  const made = await makePage(page, "A service")
  await publish(page, made)
  const frame = await openOnPage(page, made)
  const undo = page.getByRole("button", { name: "Undo" })
  const top = frame.locator('[data-cms-section^="header."]')
  const photos = top.locator("img")
  await expect(photos).toHaveCount(1)
  await expect(undo).toBeDisabled()

  await frame.locator("h1").hover()
  await frame.getByRole("button", { name: "Edit “Top of the page”" }).click()
  await page.getByRole("tab", { name: "Design" }).click()
  await page.getByRole("radio", { name: "Words only" }).click()
  await expect(photos).toHaveCount(0)
  await page.getByRole("radio", { name: "Deep teal" }).click()
  await expect(top).toHaveCSS("background-color", "rgb(10, 107, 96)")
  await expect(frame.locator("h1")).toHaveCSS("color", "rgb(255, 255, 255)")
  await page.getByLabel("Color code").fill("#ffe4b5")
  await expect(top).toHaveCSS("background-color", "rgb(255, 228, 181)")
  await expect(frame.locator("h1")).toHaveCSS("color", "rgb(0, 16, 27)")
  await expect(page.getByText("1 unsaved change")).toBeVisible()

  // Three steps back, two forward. The form shows the same as the page.
  await undo.click()
  await expect(page.getByRole("radio", { name: "Deep teal" })).toBeChecked()
  await undo.click()
  await undo.click()
  await expect(photos).toHaveCount(1)
  await expect(undo).toBeDisabled()
  await page.getByRole("button", { name: "Redo" }).click()
  await page.getByRole("button", { name: "Redo" }).click()
  await expect(top).toHaveCSS("background-color", "rgb(10, 107, 96)")

  // Not on the site before Save.
  const live = visitor.locator('[data-cms-section^="header."]')
  await visitor.goto(`/${made.slug}`)
  await expect(live.locator("img")).toHaveCount(1)
  await save(page, LIVE)
  await visitor.goto(`/${made.slug}`)
  await expect(live).toHaveCSS("background-color", "rgb(10, 107, 96)")
  await expect(live.locator("img")).toHaveCount(0)
})

test("sections are copied, moved, hidden and deleted on the page, and Undo brings them back", async ({ page }) => {
  const made = await makePage(page, "An event type")
  const frame = await openOnPage(page, made)
  const chip = (name: string | RegExp) => frame.locator(".cms-chip").getByRole("button", { name })
  const point = (heading: string) => frame.getByRole("heading", { name: heading }).last().hover()
  const headings = frame.locator('[data-layout-item^="block."] h2')
  const undo = page.getByRole("button", { name: "Undo" })
  const [first, photos, steps] = ["Your heading here.", "From our events.", "Three steps to your event."]
  await expect(headings).toHaveText([first, photos, steps])

  await point(photos)
  await chip("Duplicate “Photo gallery”").click()
  await expect(headings).toHaveText([first, photos, photos, steps])
  await point(steps)
  await chip("Move “Points” up").click()
  await expect(headings).toHaveText([first, photos, steps, photos])
  await point(photos)
  await chip("Delete “Photo gallery”").click()
  await expect(headings).toHaveText([first, photos, steps])
  await expect(page.getByText("Section deleted. Undo brings it back.")).toBeVisible()
  await point(first)
  await chip("Hide").click()
  await expect(frame.getByText("Hidden from the site.")).toBeVisible()

  await undo.click()
  await expect(frame.getByText("Hidden from the site.")).toHaveCount(0)
  await undo.click()
  await expect(headings).toHaveText([first, photos, steps, photos])

  // Everything at once, and Discard puts back what's saved. That can be undone too.
  await page.getByRole("button", { name: "Discard" }).click()
  await expect(headings).toHaveText([first, photos, steps])
  await undo.click()
  await expect(headings).toHaveText([first, photos, steps, photos])
  await save(page, DRAFT)
  await page.goto(`/admin/preview/${made.key}`)
  await expect(page.locator('[data-layout-item^="block."] h2')).toHaveText([first, photos, steps, photos])
})

test("photos are added to a gallery and taken out right on the page", async ({ page }) => {
  const made = await makePage(page, "An event type")
  const frame = await openOnPage(page, made)
  const photos = frame.locator('[data-cms-list$=":items"] [data-cms-kind="image"]')
  await expect(photos).toHaveCount(3)
  await frame.getByRole("button", { name: "Add a photo" }).click()
  await page.getByRole("dialog").getByRole("button", { name: /draft latte truck/i }).first().click()
  await expect(photos).toHaveCount(4)
  await photos.first().hover()
  await photos.first().getByRole("button", { name: "Remove this photo" }).click()
  await expect(photos).toHaveCount(3)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(photos).toHaveCount(4)
  await save(page, DRAFT)
  await page.goto(`/admin/preview/${made.key}`)
  await expect(page.locator('[data-cms-list$=":items"] img')).toHaveCount(4)
})

test("changes on two pages are kept, stepped through and saved together", async ({ page }) => {
  const one = await makePage(page, "Blank")
  const two = await makePage(page, "Blank")
  let frame = await openOnPage(page, one)
  const heading = () => frameOf(page).locator('h1 [data-cms-kind="text"]').first()
  const write = async (text: string) => {
    await heading().click()
    await page.keyboard.press("ControlOrMeta+A")
    await page.keyboard.type(text)
    await page.keyboard.press("Enter")
  }
  await write("Coffee for the first page")
  await page.getByLabel("Your pages").selectOption({ label: `${two.name} (draft)` })
  await expect(heading()).toHaveText(two.name)
  await write("Coffee for the second")
  await expect(page.getByText("2 unsaved changes")).toBeVisible()

  // The steps go back to the page they were taken on.
  frame = frameOf(page)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(heading()).toHaveText(two.name)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(heading()).toHaveText(one.name)
  await expect(page.getByLabel("Your pages")).toHaveValue(`/${one.key}`)
  // The keys do the same, wherever the last click was.
  await frame.locator("footer").click({ position: { x: 5, y: 5 } })
  await page.keyboard.press("ControlOrMeta+Shift+Z")
  await page.keyboard.press("ControlOrMeta+Y")
  await expect(page.getByText("2 unsaved changes")).toBeVisible()
  await page.keyboard.press("ControlOrMeta+S")
  await expect(page.getByText(DRAFT)).toBeVisible()
  for (const [made, text] of [
    [one, "Coffee for the first page"],
    [two, "Coffee for the second"],
  ] as const) {
    await page.goto(`/admin/preview/${made.key}`)
    await expect(page.getByRole("heading", { level: 1 })).toContainText(text)
  }
})

test("every ready section can be added, and looks the same on the site", async ({ page, visitor }) => {
  test.slow()
  const made = await makePage(page, "Blank")
  await publish(page, made)
  page.on("dialog", (dialog) => dialog.accept())
  const frame = await openOnPage(page, made)
  const added = frame.locator('[data-layout-item^="block."]')
  const tiles = page.getByRole("dialog").getByRole("region").filter({ hasNotText: "Changes how the top" }).getByRole("button")

  await frame.getByRole("button", { name: "Add a section" }).click()
  const count = await tiles.count()
  expect(count).toBeGreaterThan(40)
  for (let i = 0; i < count; i++) {
    if (i) await frame.getByRole("button", { name: "Add a section" }).evaluate((button: HTMLElement) => button.click())
    await tiles.nth(i).evaluate((tile: HTMLElement) => tile.click())
    await expect(added).toHaveCount(i + 1)
  }
  await save(page, LIVE)
  await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled()

  const edited = await frame.locator("body").evaluate(words)
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.locator('[data-layout-item^="block."]')).toHaveCount(count)
  const shown = await visitor.evaluate(words)
  expect(shown).toEqual(edited)

  // Every line is what its field says, letter for letter: typing on the page
  // stores what's there.
  const rows = new Map((await database`select key, data from wake_content`).map(({ key, data }) => [key, data as Row]))
  let lines = 0
  for (const [mark, text] of shown) {
    const { key, path } = parseMark(mark)
    const row = rows.get(key)
    if (!row || !isBlockType(row.type) || fieldAt(templateOf(row.type).fields, path)?.type !== "text") continue
    expect(text.replace(/\u00a0/g, " "), mark).toBe(getAt(row, path))
    lines++
  }
  expect(lines).toBeGreaterThan(200)

  // Nothing runs off the side of a phone.
  await visitor.setViewportSize({ width: 390, height: 844 })
  expect(await visitor.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test("a section from your own HTML and CSS stays in its place and runs no code", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  const frame = await openOnPage(page, made)
  await frame.getByRole("button", { name: "Add a section" }).click()
  const library = page.getByRole("dialog")
  await library.getByRole("button", { name: "Custom code", exact: true }).click()
  await library.getByRole("button", { name: "HTML and CSS", exact: true }).click()
  await expect(frame.getByRole("heading", { name: "Your own section." })).toBeVisible()
  // The page goes to the new section, with the panel open beside it.
  const top = () => frame.locator("[data-own]").evaluate((own) => own.closest("section")!.getBoundingClientRect().top)
  await expect.poll(async () => Math.abs((await top()) - 140)).toBeLessThan(20)

  const code = page.getByLabel("HTML and CSS")
  await code.fill(
    `h1, h2 { color: rgb(200, 0, 0) } body { padding: 7px } header { display: none } #last { position: fixed; top: 0; right: 0; margin: 0 } img:last-child { margin-bottom: -40rem }
<h2>Coffee club</h2>\n<a href="#quote">Join us</a>\n<img src="/none.webp" alt="" onerror="document.title = 'ran'"><script>document.title = "ran"</script>\n<p id="last">Every Friday</p>\n`,
  )
  await expect(page.getByText("JavaScript doesn’t run in here")).toBeVisible()
  await code.press("ControlOrMeta+End")
  await page.getByRole("button", { name: "Add a photo" }).click()
  await page.getByRole("dialog").getByRole("button", { name: /draft latte truck/i }).first().click()
  await expect(code).toHaveValue(/Every Friday<\/p>\s*<img src="\/[^"]+" alt="[^"]*"/)

  // The same in the editor and on the site: its own part has the styles, the
  // rest of the page has none of them.
  const check = async (on: FrameLocator | Page) => {
    const own = on.locator("[data-own]")
    await expect(own.getByRole("heading", { name: "Coffee club" })).toHaveCSS("color", "rgb(200, 0, 0)")
    await expect(own).toHaveCSS("padding-top", "7px")
    await expect(on.locator("h1")).toHaveCSS("color", "rgb(0, 16, 27)")
    await expect(on.locator("body")).toHaveCSS("padding-top", "0px")
    await expect(on.locator("header").first()).toBeVisible()
    await own.locator("img").last().scrollIntoViewIfNeeded()
    await expect.poll(() => own.locator("img").last().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(100)
    // What's fixed in there stays in there.
    const [line, box] = [await own.locator("#last").boundingBox(), await own.boundingBox()]
    expect(Math.abs(line!.y - box!.y)).toBeLessThan(2)
  }
  await check(frame)
  await save(page, LIVE)
  await visitor.goto(`/${made.slug}`)
  await check(visitor)
  await expect(visitor.locator("script", { hasText: "ran" })).toHaveCount(0)
  await expect(visitor).toHaveTitle(`${made.name} | Wake Mobile Café`)
  // A photo too tall for the section doesn't cover the next one.
  await visitor.getByRole("heading", { name: "Bring the full Wake experience" }).click({ trial: true })
  await visitor.getByRole("link", { name: "Join us" }).click()
  await expect(visitor).toHaveURL(new RegExp(`/${made.slug}#quote$`))
})

test("HTML and CSS go in one box together, up to 10,000 lines", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  const frame = await openOnPage(page, made)
  await frame.getByRole("button", { name: "Add a section" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "HTML and CSS", exact: true }).click()

  // A click on its words opens everything there is about the section.
  const code = page.getByLabel("HTML and CSS")
  await expect(code).toBeVisible()
  await page.getByRole("button", { name: "Close the panel" }).click()
  await expect(code).toBeHidden()
  await frame.getByRole("heading", { name: "Your own section." }).click()
  await expect(code).toBeVisible()
  await expect(page.getByLabel("Name", { exact: true })).toBeVisible()

  // Pasted over the example: the CSS is the design, not words on the page.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  const paste = async (text: string) => {
    await code.focus()
    await page.evaluate((text) => navigator.clipboard.writeText(text), text)
    await page.keyboard.press("ControlOrMeta+V")
  }
  const pasted = `<div class="club">\n  <h2>Coffee club</h2>\n</div>\n\n.club {\n  padding: 9px;\n}\n\n.club h2 {\n  color: rgb(200, 0, 0);\n}\n`
  await paste(pasted.replaceAll("\n", "\r\n"))
  await expect(code).toHaveValue(pasted)
  await expect(page.getByText("12 of 10,000 lines")).toBeVisible()
  const check = async (on: FrameLocator | Page) => {
    const own = on.locator("[data-own]")
    await expect(own.getByRole("heading", { name: "Coffee club" })).toHaveCSS("color", "rgb(200, 0, 0)")
    await expect(own.locator(".club")).toHaveCSS("padding-top", "9px")
    expect((await own.evaluate((box) => [...box.children].map((child) => child.textContent!.trim()))).join("")).toBe("Coffee club")
  }
  await check(frame)

  // Too much isn't cut in the middle: it isn't taken, and what was there stays.
  await code.press("ControlOrMeta+End")
  await paste("<br>\n".repeat(10_000))
  await expect(page.getByText("Nothing was added. That’s 10,012 lines of code")).toBeVisible()
  await expect(code).toHaveValue(pasted)
  await code.press("Enter")
  await expect(page.getByText("Nothing was added.")).toBeHidden()
  await code.fill("<br>\n".repeat(10_000))
  await expect(page.getByText("Nothing was added. That’s 10,001 lines of code")).toBeVisible()
  await expect(code).toHaveValue(`${pasted}\n`)
  await check(frame)

  await save(page, LIVE)
  await visitor.goto(`/${made.slug}`)
  await check(visitor)
})

test("an empty place for a photo shows in the editor, never on the site", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  const frame = await openOnPage(page, made)
  await frame.getByRole("button", { name: "Add a section" }).click()
  await page.getByRole("dialog").getByRole("region", { name: "Top of the page" }).getByRole("button", { name: "Three photos" }).click()
  await expect(frame.getByText("Second photo")).toBeVisible()
  await expect(frame.getByText("Third photo")).toBeVisible()
  await save(page, LIVE)
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(made.name)
  await expect(visitor.locator('[data-cms-section^="header."] img')).toHaveCount(1)
  await expect(visitor.getByText("Second photo")).toHaveCount(0)
})

test("a section's own screen has its designs too, and shows how it looks", async ({ page }) => {
  const made = await makePage(page, "A service")
  await page.getByRole("link", { name: "Text and photo" }).first().click()
  const picture = page.getByRole("figure").filter({ hasText: "How it looks" })
  await expect(picture.locator("img")).toHaveCount(1)
  await page.getByRole("tab", { name: "Design" }).click()
  await page.getByRole("radio", { name: "Words only" }).click()
  await expect(picture.locator("img")).toHaveCount(0)
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText(DRAFT)
  await page.goto(`/admin/preview/${made.key}`)
  await expect(page.locator('[data-layout-item^="block."]').first().locator("img")).toHaveCount(0)

  // Copied from the list, right below the first.
  await page.goto(`/admin/pages/${made.key}`)
  await page.getByRole("button", { name: "Duplicate “Text and photo”" }).click()
  await expect(page.getByRole("status")).toContainText("Duplicated, right below it.")
  await expect(page.getByRole("button", { name: "Duplicate “Text and photo”" })).toHaveCount(2)
})

test("designs and colors can be picked with the keyboard alone", async ({ page }) => {
  await makePage(page, "A service")
  await page.getByRole("link", { name: "Text and photo" }).first().click()
  const picked = (name: string) => page.getByRole("radiogroup", { name, exact: true }).getByRole("radio", { checked: true })
  await page.getByRole("tab", { name: "Content" }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(page.getByRole("tab", { name: "Design" })).toBeFocused()
  await expect(page.getByRole("tab", { name: "Design" })).toHaveAttribute("aria-selected", "true")

  // One Tab for the whole group, arrows inside it.
  await page.keyboard.press("Tab")
  const first = await picked("Design").getAttribute("aria-label")
  await expect(picked("Design")).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(picked("Design")).toBeFocused()
  expect(await picked("Design").getAttribute("aria-label")).not.toBe(first)
  await page.keyboard.press("ArrowLeft")
  await expect(picked("Design")).toHaveAttribute("aria-label", first!)
  await picked("Background").focus()
  const color = await picked("Background").getAttribute("aria-label")
  await page.keyboard.press("ArrowDown")
  await expect(picked("Background")).not.toHaveAttribute("aria-label", color!)
  await expect(page.getByRole("button", { name: "Save changes" })).toBeEnabled()
})

test("a page can be edited on a phone", async ({ page }) => {
  const made = await makePage(page, "A service")
  await page.setViewportSize({ width: 390, height: 844 })
  const frame = await openOnPage(page, made)
  const button = page.getByRole("button", { name: "Save changes" })
  await expect(button).toBeInViewport({ ratio: 1 })
  const line = frame.locator('h1 [data-cms-kind="text"]').first()

  // Into a line and out again: nothing to undo.
  await line.click()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled()
  await line.click()
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.type("Typed on a phone")
  await save(page, DRAFT)
  await page.getByRole("button", { name: "Close the message" }).click()
  await expect(page.getByText(DRAFT)).toHaveCount(0)

  // Every page is in the one list.
  await page.getByRole("combobox", { name: "Page", exact: true }).selectOption({ label: "Menu" })
  await expect(frame.getByRole("heading", { level: 1 })).toContainText("Coffee and food")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.goto(`/admin/pages/${made.key}`)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)

  // The way out of the library stays on the screen.
  await page.getByRole("button", { name: "Add a section" }).click()
  const library = page.getByRole("dialog", { name: "Add a section" })
  await library.getByRole("navigation").getByRole("button", { name: "Reviews" }).click()
  await expect(library.getByRole("heading", { name: "Reviews" })).toBeInViewport()
  await expect(library.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 })
})

test("a new page can start as a copy of the home page", async ({ page, visitor }) => {
  await page.goto("/admin/pages/home")
  await page.getByRole("link", { name: "Copy", exact: true }).click()
  await expect(page.getByLabel("Page to copy")).toHaveValue("home")
  const name = unique("Wedding coffee")
  await page.getByLabel("Page name").fill(name)
  await page.getByRole("button", { name: "Create the draft" }).click()
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()
  const made = { key: page.url().split("/").at(-1)!, name, slug: slugOf(name) }
  await publish(page, made)

  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(name)
  const sections = (on: Page) => on.locator("main h2").allTextContents()
  const copied = await sections(visitor)
  await expect(visitor.locator("#quote")).toHaveCount(1)
  // Its buttons stay on the page: the packages, and the form at the end.
  await visitor.getByRole("link", { name: "See the packages" }).click()
  await expect(visitor).toHaveURL(new RegExp(`/${made.slug}#block-[0-9a-f]{8}$`))
  await expect(visitor.getByRole("heading", { name: "Our mobile coffee packages." })).toBeInViewport()
  await visitor.goto("/")
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText("Coffee catering in")
  expect(copied).toEqual(await sections(visitor))
})
