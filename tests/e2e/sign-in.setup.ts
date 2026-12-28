import { expect, test } from "@playwright/test"
import { SIGNED_IN } from "./editor"

test("sign in to the editor", async ({ page }) => {
  await page.goto("/admin")
  await expect(page).toHaveURL(/\/admin\/login/)

  await page.getByLabel("Username").fill("tester")
  await page.getByLabel("Password", { exact: true }).fill("wrong")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByText("That username or password isn’t right.")).toBeVisible()

  await page.getByLabel("Username").fill("tester")
  await page.getByLabel("Password", { exact: true }).fill("only-for-tests")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
  await page.context().storageState({ path: SIGNED_IN })
})
