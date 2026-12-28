// The editor's single login. The username, password and signing secret live
// in environment variables only (ADMIN_USERNAME, ADMIN_PASSWORD, AUTH_SECRET),
// never in the code: the repository is public.
//
// A session is a signed cookie: base64url(JSON {u, exp}) + "." + HMAC-SHA256.
// Web Crypto only, so the same code runs in proxy.ts and in Server Actions.

export const SESSION_COOKIE = "wake_editor"
export const SESSION_SECONDS = 7 * 24 * 60 * 60

const encoder = new TextEncoder()

function toBase64Url(bytes: Uint8Array) {
  let binary = ""
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

async function hmac(data: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ])
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data)))
}

// Compares two byte arrays without stopping at the first difference.
function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

// Where the login leads: to a page of the editor, whatever a link to it says.
// A browser turns "/admin/..//other.site" into the address of another site.
export const insideEditor = (path: unknown): string =>
  typeof path === "string" && /^\/admin(\/[\w\-./]*)?$/.test(path) && !/\.\.|\/\//.test(path) && !path.startsWith("/admin/login") ? path : "/admin"

export const authConfigured = () =>
  Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD && (process.env.AUTH_SECRET?.length ?? 0) >= 32)

// Hash both sides first so the comparison takes the same time whatever the input.
export async function checkCredentials(username: string, password: string) {
  if (!authConfigured()) return false
  const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(s)))
  const [u1, u2, p1, p2] = await Promise.all([
    digest(username),
    digest(process.env.ADMIN_USERNAME!),
    digest(password),
    digest(process.env.ADMIN_PASSWORD!),
  ])
  const userOk = sameBytes(u1, u2)
  const passOk = sameBytes(p1, p2)
  return userOk && passOk
}

export async function createSessionToken(username: string) {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ u: username, exp: Date.now() + SESSION_SECONDS * 1000 })))
  const signature = toBase64Url(await hmac(payload, process.env.AUTH_SECRET!))
  return `${payload}.${signature}`
}

export async function readSessionToken(token: string | undefined | null): Promise<{ u: string } | null> {
  if (!token || !authConfigured()) return null
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return null
  try {
    const expected = await hmac(payload, process.env.AUTH_SECRET!)
    if (!sameBytes(expected, fromBase64Url(signature))) return null
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as { u?: unknown; exp?: unknown }
    if (typeof data.u !== "string" || typeof data.exp !== "number" || data.exp < Date.now()) return null
    return { u: data.u }
  } catch {
    return null
  }
}
