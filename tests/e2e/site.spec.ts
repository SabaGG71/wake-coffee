import { expect, makePage, publish, seo, sitemap, test } from "./editor"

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
