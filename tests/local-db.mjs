// A small Postgres in memory (PGlite) that answers the way Neon's HTTP address
// does, so the whole site and its editor can run without a real database. It
// starts empty and forgets everything when it stops. src/db/index.ts talks to
// it when DATABASE_HTTP_URL is set.
import { createServer } from "node:http"
import { PGlite } from "@electric-sql/pglite"

// The same tables as src/db/schema.ts.
const TABLES = `
  create table wake_content (key text primary key, data jsonb not null, updated_at timestamptz not null default now());
  create table wake_media (id text primary key, name text not null, alt text not null default '', width integer not null,
    height integer not null, bytes integer not null, created_at timestamptz not null default now());
  create table wake_media_files (media_id text not null references wake_media(id) on delete cascade, width integer not null,
    data bytea not null, primary key (media_id, width));
`

// Neon sends and returns every value as Postgres text, and the driver in the
// site converts it. This says "leave it as it is" for every type.
const asText = new Proxy({}, { get: () => (value) => value })

async function run(db, { query, params = [] }) {
  const result = await db.query(query, params, { rowMode: "array", parsers: asText, serializers: asText })
  return {
    command: query.trim().split(/\s/, 1)[0].toUpperCase(),
    rowCount: result.affectedRows || result.rows.length,
    rows: result.rows,
    fields: result.fields,
  }
}

export async function startLocalDatabase(port) {
  const db = new PGlite()
  await db.exec(TABLES)

  const server = createServer(async (request, response) => {
    const send = (status, body) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body))
    try {
      const chunks = []
      for await (const chunk of request) chunks.push(chunk)
      send(200, await run(db, JSON.parse(Buffer.concat(chunks).toString())))
    } catch (error) {
      send(400, { message: error.message, code: error.code })
    }
  })
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve))
}
