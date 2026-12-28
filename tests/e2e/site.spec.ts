import { changeSettings, expect, makePage, publish, seo, sitemap, test, unique } from "./editor"

// The site itself: what has to keep working whatever is added in the editor.

test("home, menu and quote open with their own title and one main heading", async ({ visitor, request }) => {
  for (const [path, title] of [
    ["/", "Coffee Catering in Monmouth & Ocean County, NJ | Wake Mobile Café"],
    ["/menu", "Coffee & Food Catering Menu | Wake Mobile Café"],
    ["/quote", "Get a Coffee Catering Quote | Wake Mobile Café"],
  ]) {
    expect((await request.get(path)).status()).toBe(200)
    const head = await seo(visitor, path)
    expect(head.title).toBe(title)
    expect(new URL(head.canonical!).pathname).toBe(path)
    expect(head.image).toMatch(/\/opengraph-image\.jpg$/)
    await expect(visitor.getByRole("heading", { level: 1 })).toHaveCount(1)
  }
  expect(await sitemap(request)).toEqual(expect.arrayContaining(["/", "/menu", "/quote"]))
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin")
  expect((await request.get("/opengraph-image.jpg")).headers()["content-type"]).toBe("image/jpeg")
})

// A save empties the site's cache. The first click after it once got half a
// page and "This page couldn't load" (a bug in Next 16.4, fixed in 16.5).
test("a link opens its page right after something was saved", async ({ page, visitor }) => {
  await visitor.goto("/")
  await publish(page, await makePage(page, "Blank"))
  await visitor.getByRole("link", { name: "Get my custom quote" }).first().click()
  await expect(visitor).toHaveURL(/\/quote$/)
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText("coffee catering quote")
})

// A page that's put together while a save is under way has the old text, and the
// server keeps it as if it were new. It must not stay (src/cms/refresh.ts).
test("a page opened during a save doesn't stay on the old text", async ({ page, request }) => {
  const made = await makePage(page, "Blank")
  await publish(page, made)
  const sent = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/settings"))
  const renamed = unique("Renamed")
  await changeSettings(page, made, async () => {
    await page.getByLabel("Page name").fill(renamed)
    await page.getByRole("switch", { name: "Link to it in the footer" }).click()
  })
  const save = await sent
  const headers = Object.fromEntries(Object.entries(await save.allHeaders()).filter(([name]) => !name.startsWith(":")))
  const rename = (name: string) => page.request.post(save.url(), { headers, data: save.postData()!.replaceAll(renamed, name) })
  const menuShows = async (name: string) => (await (await request.get("/menu")).text()).includes(name)

  // Two saves close together, like "Edit on the page" with two sections
  // changed, while visitors keep opening the menu. Again, until it's caught.
  let last = ""
  for (let round = 0, caught = false; round < 12 && !caught; round++) {
    let saving = true
    const visitors = [0, 15, 30].map(async (start) => {
      await page.waitForTimeout(start)
      while (saving) await menuShows(last)
    })
    await rename(unique("First save"))
    await page.waitForTimeout(round * 10)
    await rename((last = unique("Last save")))
    saving = false
    await Promise.all(visitors)
    caught = !(await menuShows(last))
  }

  await expect.poll(() => menuShows(last), { timeout: 15_000 }).toBe(true)
})

test("nobody can use the editor without signing in", async ({ page, visitor, request, playwright, baseURL }) => {
  for (const path of ["/admin", "/admin/pages/new", "/admin/visual", "/admin/preview"]) {
    await visitor.goto(path)
    await expect(visitor).toHaveURL(/\/admin\/login/)
  }

  // Sending the editor's own "create" request again, signed out, does nothing.
  const sent = page.waitForRequest((r) => r.method() === "POST" && Boolean(r.headers()["next-action"]))
  const made = await makePage(page, "Blank")
  const create = await sent
  const signedOut = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  const data = create.postData()!.replaceAll(made.slug, `${made.slug}-again`)
  const headers = Object.fromEntries(Object.entries(await create.allHeaders()).filter(([name]) => name !== "cookie" && !name.startsWith(":")))
  for (const path of ["/admin/pages/new", "/admin/login", "/"]) await signedOut.post(path, { headers, data, maxRedirects: 0 })
  await signedOut.dispose()
  await page.goto("/admin")
  await expect(page.getByText(`/${made.slug}`, { exact: true })).toBeVisible()
  await expect(page.getByText(`/${made.slug}-again`)).toHaveCount(0)
  expect(await sitemap(request)).not.toContain(`/${made.slug}-again`)
})
