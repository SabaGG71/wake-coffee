"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SESSION_COOKIE, SESSION_SECONDS, authConfigured, checkCredentials, createSessionToken } from "@/cms/auth"

export type LoginState = { error?: string }

// Only paths inside the editor, so the login can't bounce anyone off the site.
const safeNext = (value: unknown) =>
  typeof value === "string" && /^\/admin(\/[\w\-./]*)?$/.test(value) && !value.startsWith("/admin/login")
    ? value
    : "/admin"

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!authConfigured()) {
    return { error: "The editor isn’t set up on this server yet (missing login settings)." }
  }
  const username = String(formData.get("username") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  if (!(await checkCredentials(username, password))) {
    // A short pause makes guessing slow.
    await new Promise((resolve) => setTimeout(resolve, 700))
    return { error: "That username or password isn’t right." }
  }
  ;(await cookies()).set(SESSION_COOKIE, await createSessionToken(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  })
  redirect(safeNext(formData.get("next")))
}
