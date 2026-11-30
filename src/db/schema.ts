// The site editor's tables. Every name starts with wake_ so this schema can
// share a database safely (drizzle.config.ts only ever touches wake_*).
import { customType, integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core"

// Postgres bytea. Written as hex text ("\x...") so it works the same through
// every driver; read back from either a Buffer or that hex text.
const bytea = customType<{ data: Buffer; driverData: string | Buffer }>({
  dataType: () => "bytea",
  toDriver: (value) => "\\x" + value.toString("hex"),
  fromDriver: (value) =>
    typeof value === "string" ? Buffer.from(value.replace(/^\\x/, ""), "hex") : Buffer.from(value),
})

// One row per editable section ("home.hero", "menu.tea" ...). `data` holds only
// what was edited; the site fills everything else from the defaults in code.
export const content = pgTable("wake_content", {
  key: text("key").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

// Photos uploaded in the editor.
export const media = pgTable("wake_media", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  alt: text("alt").notNull().default(""),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

// Each upload in the same six widths as the built-in photos (WebP), so pages
// never need Vercel's image optimizer.
export const mediaFiles = pgTable(
  "wake_media_files",
  {
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    width: integer("width").notNull(),
    data: bytea("data").notNull(),
  },
  (t) => [primaryKey({ columns: [t.mediaId, t.width] })],
)
