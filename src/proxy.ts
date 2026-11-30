import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE, readSessionToken } from "@/cms/auth"

// Signed-out visitors to /admin go to the login page. Pages and Server Actions
// check the session again themselves (src/cms/session.ts).
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname === "/admin/login") return NextResponse.next()

  const session = await readSessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  if (session) return NextResponse.next()

  const login = new URL("/admin/login", request.url)
  if (pathname !== "/admin") login.searchParams.set("next", pathname + search)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
}
