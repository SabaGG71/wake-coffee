import type { Page } from "@playwright/test"
import { expect, makePage, publish, test, unique } from "./editor"

// From one screen of the editor to the next by its links, the way people go.
// Next keeps the last screens as they were left. A test that opens each one by
// its address starts over every time, and never sees what comes back with them.

const menu = (page: Page, name: string) => page.getByRole("navigation", { name: "Editor" }).getByRole("link", { name }).click()
// The page's own button. The menu has one too, for the home page.
const editOnPage = (page: Page) => page.getByRole("main").getByRole("link", { name: "Edit on the page" }).click()
const frame = (page: Page) => page.frameLocator('iframe[title="The site, ready to edit"]')
const heading = (page: Page) => frame(page).locator('h1 [data-cms-kind="text"]').first()

async function save(page: Page, button = "Save changes") {
  await page.getByRole("button", { name: button }).click()
  await expect(page.getByRole("status")).toContainText("Saved.")
}

async function typeOver(page: Page, field: ReturnType<typeof heading>, text: string) {
  await field.click()
  await page.keyboard.press("ControlOrMeta+A")
  await page.keyboard.type(text)
  await page.keyboard.press("Enter")
}

test("a screen shows what was saved on the others, and never puts the old text back", async ({ page }) => {
  const made = await makePage(page, "A service")
  await editOnPage(page)
  await expect(heading(page)).toHaveText(made.name)

  // The heading is changed on the section's own screen.
  await page.getByRole("link", { name: "Editor", exact: true }).click()
  await menu(page, made.name)
  await page.getByRole("link", { name: "Edit “Top of the page”" }).click()
  await page.getByLabel("Heading", { exact: true }).fill("Coffee for your wedding")
  await save(page)

  // The page has it, and something else is changed there.
  await menu(page, made.name)
  await editOnPage(page)
  await expect(heading(page)).toHaveText("Coffee for your wedding")
  await typeOver(page, frame(page).locator('[data-cms$=":button"]').first(), "Get a price")
  await save(page)

  await page.getByRole("link", { name: "Editor", exact: true }).click()
  await menu(page, made.name)
  await page.getByRole("link", { name: "Edit “Top of the page”" }).click()
  await expect(page.getByLabel("Heading", { exact: true })).toHaveValue("Coffee for your wedding")
  await expect(page.getByLabel("Button", { exact: true })).toHaveValue("Get a price")
})

test("a page made on the way opens in “Edit on the page”", async ({ page }) => {
  await page.goto("/admin")
  await menu(page, "Edit on the page")
  await expect(heading(page)).toBeVisible()
  await page.getByRole("combobox", { name: "Your pages" }).selectOption({ label: "New page…" })

  const name = unique("Made on the way")
  await page.getByText("Blank", { exact: true }).click()
  await page.getByLabel("Page name").fill(name)
  await page.getByRole("button", { name: "Create the draft" }).click()
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()
  await editOnPage(page)
  await expect(heading(page)).toHaveText(name)
})

test("the list of sections knows what was added or hidden on a section's own screen", async ({ page, visitor }) => {
  const made = await makePage(page, "A service")
  await publish(page, made)
  const line = unique("Now booking weddings")
  const statement = visitor.getByRole("heading", { name: line })

  await page.getByRole("button", { name: "Add a section" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Big statement", exact: true }).click()
  await page.getByLabel("Big line").fill(line)
  await page.getByRole("button", { name: "Save and show on the site" }).click()
  await expect(page.getByRole("status")).toContainText("It’s on the site now.")

  await page.getByRole("link", { name: made.name }).last().click()
  await page.getByRole("button", { name: "Move “From our events.” up" }).click()
  await save(page, "Save order")
  await visitor.goto(`/${made.slug}`)
  await expect(statement).toBeVisible()

  // Hidden there, and back with the browser's own button.
  await page.getByRole("link", { name: `Edit “${line}”` }).click()
  await page.getByRole("button", { name: "Hide from the site" }).click()
  await expect(page.getByRole("status")).toContainText("Hidden.")
  await page.goBack()
  await expect(page.getByRole("button", { name: "Show", exact: true })).toHaveCount(1)
  await page.getByRole("button", { name: "Move “From our events.” down" }).click()
  await save(page, "Save order")
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(statement).toHaveCount(0)
})

test("a step back after a save can be saved too", async ({ page, visitor }) => {
  await page.goto("/admin/visual?page=/menu")
  await expect(heading(page)).toBeVisible()
  const original = (await heading(page).textContent())!
  await typeOver(page, heading(page), "Coffee for your wedding")
  await save(page)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(heading(page)).toHaveText(original)
  await save(page)
  await visitor.goto("/menu")
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(original)
})

test("two tabs keep each other's text", async ({ page, context }) => {
  const made = await makePage(page, "Blank")
  const path = `/admin/edit/${made.key.replace("page.", "header.")}`
  const other = await context.newPage()
  await Promise.all([page.goto(path), other.goto(path)])
  await other.getByLabel("Button", { exact: true }).fill("Get a price")
  await save(other)
  await page.getByLabel("Heading", { exact: true }).fill("Coffee for your wedding")
  await save(page)
  await page.reload()
  await expect(page.getByLabel("Heading", { exact: true })).toHaveValue("Coffee for your wedding")
  await expect(page.getByLabel("Button", { exact: true })).toHaveValue("Get a price")
})

test("what's typed stays when a save doesn't get through", async ({ page, context }) => {
  const made = await makePage(page, "Blank")
  await page.goto(`/admin/edit/${made.key.replace("page.", "header.")}`)
  const field = page.getByLabel("Heading", { exact: true })
  await field.fill("A long text nobody wants to type twice")
  await context.setOffline(true)
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText("That didn’t go through.")
  await expect(field).toHaveValue("A long text nobody wants to type twice")
  await context.setOffline(false)
  await save(page)
})
