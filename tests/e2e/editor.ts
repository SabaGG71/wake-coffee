import { existsSync, readFileSync } from "node:fs"
import { expect, test as base, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test"

// Shared by the browser tests: a page that's signed in to the editor, and the
// few steps almost every test starts with.

export const SIGNED_IN = "test-results/signed-in.json"

// Nothing leaves the computer: no map tiles, and no view counted on the quote form.
const stayLocal = (context: BrowserContext) => context.route((url) => url.hostname !== "localhost", (route) => route.abort())

// Any error thrown on a page fails the test that opened it.
async function withoutErrors(page: Page, run: (page: Page) => Promise<void>) {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await run(page)
  expect(errors, "errors thrown on the page").toEqual([])
}

// What the server logged (tests/serve.mjs). A page Next can't build ahead of time
// still opens here, and only here: on Vercel it's a 500.
const LOG = "test-results/server-errors.log"
const logged = () => (existsSync(LOG) ? readFileSync(LOG, "utf8") : "")

export const test = base.extend<{ visitor: Page; server: void }>({
  server: [
    async ({}, run) => {
      const before = logged().length
      await run()
      const errors = logged().slice(before).split("\n").filter((line) => /Error\b/.test(line))
      expect(errors, "errors the server logged").toEqual([])
    },
    { auto: true },
  ],
  storageState: SIGNED_IN,
  context: async ({ context }, run) => {
    await stayLocal(context)
    await run(context)
  },
  page: async ({ page }, run) => withoutErrors(page, run),
  // Someone who isn't signed in.
  visitor: async ({ browser, baseURL }, run) => {
    const context = await browser.newContext({ baseURL, storageState: undefined })
    await stayLocal(context)
    await withoutErrors(await context.newPage(), run)
    await context.close()
  },
})
export { expect }

// The tests share one database, so every page gets a name of its own.
export const unique = (name: string) => `${name} ${Math.random().toString(36).slice(2, 7)}`
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-")

export type Made = { key: string; name: string; slug: string }

// Makes a draft from the "New page" screen and ends on its list of sections.
export async function makePage(page: Page, from: string, name = unique("Test page")): Promise<Made> {
  await page.goto("/admin/pages/new")
  await page.getByText(from, { exact: true }).click()
  await page.getByLabel("Page name").fill(name)
  await page.getByRole("button", { name: "Create the draft" }).click()
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/pages\/page\.[0-9a-f]{8}$/)
  return { key: page.url().split("/").at(-1)!, name, slug: slugOf(name) }
}

export async function publish(page: Page, made: Made) {
  await page.goto(`/admin/pages/${made.key}`)
  page.once("dialog", (dialog) => dialog.accept())
  await page.getByRole("button", { name: "Publish page" }).click()
  await expect(page.getByText("Published", { exact: true })).toBeVisible()
}

// Changes on the "Address and Google" screen.
export async function changeSettings(page: Page, made: Made, change: () => Promise<void>) {
  await page.goto(`/admin/pages/${made.key}/settings`)
  await change()
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("status")).toContainText("Saved.")
}

export const sitemap = async (request: APIRequestContext) =>
  [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)

// What search engines and shared links read from a page.
export async function seo(page: Page, path: string) {
  await page.goto(path)
  const attribute = async (selector: string, name: string) => {
    const element = page.locator(selector).first()
    return (await element.count()) ? element.getAttribute(name) : null
  }
  const schema = await page.locator('script[type="application/ld+json"]').allTextContents()
  const nodes = schema.flatMap((json) => (JSON.parse(json)["@graph"] ?? [JSON.parse(json)]) as Record<string, unknown>[])
  return {
    title: await page.title(),
    description: await attribute('meta[name="description"]', "content"),
    canonical: await attribute('link[rel="canonical"]', "href"),
    robots: await attribute('meta[name="robots"]', "content"),
    image: await attribute('meta[property="og:image"]', "content"),
    schema: Object.fromEntries(nodes.map((node) => [node["@type"] as string, node])) as Record<string, Record<string, unknown> | undefined>,
  }
}
