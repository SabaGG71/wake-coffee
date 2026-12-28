import { expect, makePage, publish, test } from "./editor"

// "Edit on the page", on a page made in the editor.

test("text typed on the page, and a section added there, are saved to the draft", async ({ page }) => {
  const made = await makePage(page, "Blank")
  await page.getByRole("link", { name: "Edit on the page" }).last().click()
  const frame = page.frameLocator('iframe[title="The site, ready to edit"]')
  const save = page.getByRole("button", { name: "Save changes" })

  // The marks appear once the page inside the frame is ready.
  const heading = frame.locator('h1 [data-cms-kind="text"]').first()
  await expect(heading).toHaveText(made.name)
  await heading.click()
  await page.keyboard.press("ControlOrMeta+A")
  await page.keyboard.type("Coffee for the whole office")
  await page.keyboard.press("Enter")
  await save.click()
  await expect(page.getByText("Saved. The page is still a draft.")).toBeVisible()

  await frame.locator("h1").hover()
  await frame.getByRole("button", { name: "Add section" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Big statement", exact: true }).click()
  await page.getByLabel("Big line").fill("Fresh coffee, on us.")
  await save.click()
  await expect(page.getByText("Saved. The page is still a draft.")).toBeVisible()

  await page.goto(`/admin/preview/${made.key}`)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Coffee for the whole office")
  await expect(page.getByRole("heading", { name: "Fresh coffee, on us." })).toBeVisible()
})

// On a slow computer the page can be ready before the editor listens, and
// people don't wait for either.
test("on a slow computer the page wakes up, and what's typed shows on it right away", async ({ page }) => {
  const made = await makePage(page, "Blank")
  const computer = await page.context().newCDPSession(page)
  await computer.send("Emulation.setCPUThrottlingRate", { rate: 4 })

  for (const line of ["Fresh coffee, on us.", "Good morning, team.", "Pull up a chair."]) {
    await page.goto(`/admin/visual?page=/${made.key}`)
    const frame = page.frameLocator('iframe[title="The site, ready to edit"]')
    await expect(frame.locator('h1 [data-cms-kind="text"]').first()).toBeVisible()
    await frame.locator("h1").hover()
    await frame.getByRole("button", { name: "Add section" }).click()
    await page.getByRole("dialog").getByRole("button", { name: "Big statement", exact: true }).click()
    await page.getByLabel("Big line").fill(line)
    await expect(frame.getByRole("heading", { name: line })).toBeVisible()
    await page.getByRole("button", { name: "Save changes" }).click()
    await expect(page.getByText("Saved. The page is still a draft.")).toBeVisible()
  }
})

test("on a live page, a new section stays hidden until it's shown", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  await page.getByRole("button", { name: "Add a section" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Big statement", exact: true }).click()
  await page.getByLabel("Big line").fill("Not ready yet")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText("It stays hidden until you show it.")

  const statement = visitor.getByRole("heading", { name: "Not ready yet" })
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(made.name)
  await expect(statement).toHaveCount(0)

  await page.getByRole("button", { name: "Show on the site" }).click()
  await expect(page.getByRole("status")).toContainText("It’s on the site now.")
  await visitor.goto(`/${made.slug}`)
  await expect(statement).toBeVisible()
})

test("a live page can't lose its main heading", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  await page.goto(`/admin/edit/${made.key.replace("page.", "header.")}`)
  await page.getByLabel("Heading", { exact: true }).fill("")
  await page.getByLabel("End of the heading, in teal").fill("")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText("it needs a heading")
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(made.name)
})
