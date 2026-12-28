// What the browser tests run against: a database in memory, and the site built
// and served the way it runs live. Playwright starts and stops it, with the
// settings in playwright.config.ts.
import { spawn } from "node:child_process"
import { startLocalDatabase } from "./local-db.mjs"

const next = (...args) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...args], { stdio: "inherit" })
    child.on("exit", (code) => (code ? process.exit(code) : resolve()))
  })

const database = new URL(process.env.DATABASE_HTTP_URL ?? "")
await startLocalDatabase(Number(database.port))
await next("build")
await next("start", "-p", process.env.PORT)
