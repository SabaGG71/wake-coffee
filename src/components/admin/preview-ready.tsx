"use client"

import { useEffect } from "react"

export const READY = "data-cms-ready"

// Tells "Edit on the page" that React is done with the page in its frame, so
// the editor can start changing it. Sits inside the same <Suspense> as the
// page: React finishes everything in there together, and runs this after.
export function PreviewReady() {
  useEffect(() => {
    document.documentElement.setAttribute(READY, "")
    window.parent.dispatchEvent(new Event(READY))
  }, [])
  return null
}
