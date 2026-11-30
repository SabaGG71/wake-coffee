import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SESSION_COOKIE, readSessionToken } from "@/cms/auth"

// For pages and Server Actions in the editor. proxy.ts already sends signed-out
// visitors to the login page; this checks again wherever data is read or saved.
export async function getEditor() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  return readSessionToken(token)
}

export async function requireEditor() {
  const editor = await getEditor()
  if (!editor) redirect("/admin/login")
  return editor
}
