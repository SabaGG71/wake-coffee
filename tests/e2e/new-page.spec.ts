import { changeSettings, expect, makePage, publish, seo, sitemap, slugOf, test, unique, type Made } from "./editor"

const NOT_FOUND = "This page could not be found."

for (const [from, sections] of [
  ["A service", 4],
  ["An event type", 3],
  ["Blank", 0],
] as const) {
  test(`${from}: starts as a draft only the editor can see`, async ({ page, visitor, request }) => {
    const made = await makePage(page, from)

    // The editor sees the whole page: one main heading, the sections, the quote form.
    await page.goto(`/admin/preview/${made.key}`)
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
    await expect(page.getByRole("heading", { level: 1 })).toContainText(made.name)
    await expect(page.locator('[data-layout-item^="block."]')).toHaveCount(sections)
    await expect(page.locator("#quote")).toBeVisible()

    // Nobody else does, and nothing points at it.
    await visitor.goto(`/${made.slug}`)
    await expect(visitor.getByText(NOT_FOUND)).toBeVisible()
    await visitor.goto(`/admin/preview/${made.key}`)
    await expect(visitor).toHaveURL(/\/admin\/login/)
    expect(await sitemap(request)).not.toContain(`/${made.slug}`)
  })
}

test("publishing puts it on the site, also at an address someone tried before", async ({ page, visitor, request }) => {
  const made = await makePage(page, "A service")
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByText(NOT_FOUND)).toBeVisible()

  await publish(page, made)

  await expect(async () => expect((await request.get(`/${made.slug}`)).status()).toBe(200)).toPass()
  const head = await seo(visitor, `/${made.slug}`)
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(made.name)
  expect(head.title).toBe(`${made.name} | Wake Mobile Café`)
  expect(head.canonical).toMatch(new RegExp(`^https?://[^/]+/${made.slug}$`))
  expect(head.robots).toBeNull()
  expect(head.schema.Service).toMatchObject({ name: made.name, url: head.canonical })
  expect(head.schema.BreadcrumbList?.itemListElement).toHaveLength(2)
  expect(head.schema.FAQPage).toBeUndefined()
  expect(await sitemap(request)).toContain(`/${made.slug}`)

  // Its button goes to the quote form on the same page.
  await visitor.getByRole("link", { name: "Get my custom quote" }).first().click()
  await expect(visitor).toHaveURL(new RegExp(`/${made.slug}#quote$`))
})

test("what Google and shared links show can be set", async ({ page, visitor, request }) => {
  const made = await makePage(page, "An event type")
  await publish(page, made)
  await changeSettings(page, made, async () => {
    await page.getByLabel("Title in Google").fill("Coffee for weddings in Wall Township")
    await page.getByLabel("Description in Google").fill("Espresso drinks for your guests, served from the cart.")
    await page.getByLabel("Name of the service").fill("Wedding coffee bar")
    await page.getByRole("button", { name: "Choose a photo" }).click()
    await page.getByRole("dialog").getByRole("button", { name: /draft latte truck/i }).first().click()
  })

  const head = await seo(visitor, `/${made.slug}`)
  expect(head.title).toBe("Coffee for weddings in Wall Township")
  expect(head.description).toBe("Espresso drinks for your guests, served from the cart.")
  expect(head.schema.Service).toMatchObject({ name: "Wedding coffee bar" })
  expect(head.image).toMatch(/\/media\/wake-mobile-cafe-draft-latte-truck[\w-]*\.share\.jpg$/)
  const image = await request.get(new URL(head.image!).pathname)
  expect(image.headers()["content-type"]).toBe("image/jpeg")

  // Kept out of Google: still open to anyone with the link.
  await changeSettings(page, made, () => page.getByRole("switch", { name: "Keep it out of Google" }).click())
  expect((await seo(visitor, `/${made.slug}`)).robots).toBe("noindex, follow")
  expect(await sitemap(request)).not.toContain(`/${made.slug}`)
})

test("a footer link appears only when it's switched on", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  const link = visitor.locator("footer").getByRole("link", { name: made.name })
  await visitor.goto("/menu")
  await expect(link).toHaveCount(0)

  await changeSettings(page, made, () => page.getByRole("switch", { name: "Link to it in the footer" }).click())
  await visitor.goto("/menu")
  await link.click()
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText(made.name)
})

test("taken and reserved addresses are refused", async ({ page }) => {
  const made = await makePage(page, "Blank")
  await page.goto("/admin/pages/new")
  await page.getByLabel("Page name").fill(made.name)
  const address = page.getByLabel("Web address")
  await expect(address).toHaveValue(`${made.slug}-2`)

  for (const [slug, reason] of [
    ["menu", "opens the menu page"],
    ["quote", "opens the quote page"],
    ["admin", "taken by the site itself"],
    [made.slug, `already the address of “${made.name}”`],
  ]) {
    await address.fill(slug)
    await expect(page.getByRole("alert").filter({ hasText: reason })).toBeVisible()
    await page.getByRole("button", { name: "Create the draft" }).click()
    await expect(page).toHaveURL(/\/admin\/pages\/new$/)
  }

  // Typed any way, saved the way an address looks.
  await address.fill("Our  Café & Bar!")
  await address.blur()
  await expect(address).toHaveValue(/^our-cafe/)

  // Nor can the menu page take a made page's address.
  await page.goto("/admin/edit/settings.pages")
  await page.getByLabel("Menu page").fill(made.slug)
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText(`already the address of “${made.name}”`)
})

test("a new address keeps the old one working until another page takes it", async ({ page, visitor, request }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  const moved = slugOf(unique("moved here"))
  await changeSettings(page, made, () => page.getByLabel("Web address").fill(moved))

  for (const path of [`/${moved}`, `/${made.slug}`]) {
    const head = await seo(visitor, path)
    await expect(visitor.getByRole("heading", { level: 1 })).toContainText(made.name)
    expect(new URL(head.canonical!).pathname).toBe(`/${moved}`)
  }
  const listed = await sitemap(request)
  expect(listed).toContain(`/${moved}`)
  expect(listed).not.toContain(`/${made.slug}`)

  const other = await makePage(page, "Blank", made.name)
  expect(other.slug).toBe(made.slug)
  await publish(page, other)
  await changeSettings(page, other, () => page.getByLabel("Title in Google").fill("The other page"))
  expect((await seo(visitor, `/${made.slug}`)).title).toBe("The other page")
})

test("unpublishing takes it off the site, deleting removes it for good", async ({ page, visitor, request }) => {
  const made = await makePage(page, "An event type")
  await publish(page, made)
  page.on("dialog", (dialog) => dialog.accept())

  await page.goto(`/admin/pages/${made.key}/settings`)
  await page.getByRole("button", { name: "Unpublish" }).click()
  await expect(page.getByText("Only you can see this page")).toBeVisible()
  await visitor.goto(`/${made.slug}`)
  await expect(visitor.getByText(NOT_FOUND)).toBeVisible()
  expect(await sitemap(request)).not.toContain(`/${made.slug}`)

  await page.goto(`/admin/pages/${made.key}/settings`)
  await page.getByRole("button", { name: "Delete page" }).click()
  await page.getByRole("dialog", { name: `Delete “${made.name}”?` }).getByRole("button", { name: "Delete it" }).click()
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
  await expect(page.getByRole("link", { name: made.name })).toHaveCount(0)
  await page.goto(`/admin/pages/${made.key}`)
  await expect(page.getByText(NOT_FOUND)).toBeVisible()
})

test("whole pages are deleted from the Overview, after asking", async ({ page, visitor, request }) => {
  const live = await makePage(page, "A service")
  await publish(page, live)
  const draft = await makePage(page, "Blank")
  await page.goto("/admin")
  const remove = (made: Made) => page.getByRole("button", { name: `Delete “${made.name}”` })

  await remove(live).click()
  const asked = page.getByRole("dialog", { name: `Delete “${live.name}”?` })
  await expect(asked).toContainText(`/${live.slug} stops working right away`)
  await asked.getByRole("button", { name: "Keep it" }).click()
  await expect(asked).toBeHidden()
  expect((await request.get(`/${live.slug}`)).status()).toBe(200)

  // One right after the other: neither comes back.
  for (const made of [live, draft]) {
    await remove(made).click()
    await page.getByRole("dialog").getByRole("button", { name: "Delete it" }).click()
    await expect(page.getByRole("status")).toHaveText(`“${made.name}” is deleted.`)
    await expect(remove(made)).toHaveCount(0)
  }
  await expect(remove(live)).toHaveCount(0)
  for (const made of [live, draft]) await expect(page.getByRole("link", { name: made.name })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
  for (const made of [live, draft]) await expect(page.getByText(made.name)).toHaveCount(0)

  await visitor.goto(`/${live.slug}`)
  await expect(visitor.getByText(NOT_FOUND)).toBeVisible()
  expect(await sitemap(request)).not.toContain(`/${live.slug}`)
})

test("a copy has the same sections but its own words", async ({ page }) => {
  const made = await makePage(page, "A service")
  await changeSettings(page, made, () => page.getByLabel("Title in Google").fill("Only for the first page"))
  await page.goto(`/admin/pages/${made.key}`)
  await page.getByRole("button", { name: "Move “From our events.” up" }).click()
  await page.getByRole("button", { name: "Hide" }).last().click()
  await page.getByRole("button", { name: "Save order" }).click()
  await expect(page.getByText("Saved. The page is still a draft.")).toBeVisible()
  const sections = () => page.getByRole("main").getByRole("listitem").allInnerTexts()
  const original = (await sections()).filter((text) => !text.includes("Google"))

  await page.getByRole("link", { name: "Copy", exact: true }).click()
  const name = unique("Test copy")
  await page.getByLabel("Page name").fill(name)
  await page.getByRole("button", { name: "Create the draft" }).click()
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()
  const key = page.url().split("/").at(-1)!
  expect((await sections()).filter((text) => !text.includes("Google"))).toEqual(original)

  await page.goto(`/admin/pages/${key}/settings`)
  await expect(page.getByLabel("Title in Google")).toHaveValue("")

  // Changing the copy leaves the first page alone.
  await page.goto(`/admin/pages/${key}`)
  await page.getByRole("link", { name: "Text and photo", exact: false }).first().click()
  await page.getByLabel("Heading", { exact: true }).fill("Only on the copy")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText("Saved.")
  await page.goto(`/admin/preview/${key}`)
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name)
  await expect(page.getByRole("heading", { name: "Only on the copy" })).toBeVisible()
  await page.goto(`/admin/preview/${made.key}`)
  await expect(page.getByRole("heading", { level: 1 })).toContainText(made.name)
  await expect(page.getByRole("heading", { name: "Only on the copy" })).toHaveCount(0)
})

test("questions and answers on the page reach Google too", async ({ page, visitor }) => {
  const made = await makePage(page, "Blank")
  await page.getByRole("button", { name: "Add a section" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Questions and answers", exact: true }).click()
  await page.getByRole("button", { name: "Where do you serve?" }).click()
  await page.getByLabel("Question", { exact: true }).fill("Do you need power?")
  await page.locator(".tiptap").last().fill("One regular outlet is enough.")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText("Saved.")
  await publish(page, made)

  const { schema } = await seo(visitor, `/${made.slug}`)
  const [first] = (schema.FAQPage?.mainEntity ?? []) as { name: string; acceptedAnswer: { text: string } }[]
  expect(first).toMatchObject({ name: "Do you need power?", acceptedAnswer: { text: "One regular outlet is enough." } })
  // A blank page isn't about one service, so it doesn't claim to be.
  expect(schema.Service).toBeUndefined()
})

test("leaving with unsaved changes asks first", async ({ page }) => {
  const made = await makePage(page, "Blank")
  await page.goto(`/admin/pages/${made.key}/settings`)
  await page.getByLabel("Title in Google").fill("Not saved yet")
  page.once("dialog", (dialog) => dialog.dismiss())
  await page.getByRole("link", { name: "Sections" }).click()
  await expect(page.getByLabel("Title in Google")).toHaveValue("Not saved yet")
  page.once("dialog", (dialog) => dialog.accept())
  await page.getByRole("link", { name: "Sections" }).click()
  await expect(page.getByText("Only you can see this page")).toBeVisible()
})
