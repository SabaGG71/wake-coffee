import type { ActionResult } from "@/app/admin/actions"

// Waits for a server action, and says it in words when there's no answer: the
// connection is gone, or somebody was signed out meanwhile. Without this Next
// puts its error page in place of the screen, and what's typed there is lost.
export const reach = <T,>(action: Promise<ActionResult<T>>): Promise<ActionResult<T>> =>
  action.catch(() => ({
    ok: false,
    error: "That didn’t go through. Check your connection and try again. If you were signed out, sign in again in another tab first, so what you typed here stays.",
  }))
