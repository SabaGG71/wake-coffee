import { defineConfig } from "drizzle-kit"

// Local runs read .env.local (git-ignored).
try {
  process.loadEnvFile(".env.local")
} catch {}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL! },
  // Only ever look at the editor's own tables.
  tablesFilter: ["wake_*"],
})
