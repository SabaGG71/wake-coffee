import "server-only"
import { neon, neonConfig } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as schema from "./schema"

// The tests run against a database in memory (tests/local-db.mjs) that speaks
// Neon's HTTP protocol. Unset everywhere else.
if (process.env.DATABASE_HTTP_URL) neonConfig.fetchEndpoint = process.env.DATABASE_HTTP_URL

// Null when DATABASE_URL isn't set (a fresh checkout): the site then shows the
// default text from src/content and the editor explains what's missing.
export const db = process.env.DATABASE_URL ? drizzle(neon(process.env.DATABASE_URL), { schema }) : null

export function requireDb() {
  if (!db) throw new Error("DATABASE_URL is not set")
  return db
}
