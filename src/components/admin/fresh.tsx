"use client"

import { Fragment } from "react"
import { useRouter } from "next/navigation"

// Next keeps the last few screens as they were left, with everything they hold,
// and shows them again on the next visit. A screen of the editor would come back
// with the text from before the last save, so it starts over on every visit.
// Saving on it, or loading its data again, isn't a visit: what's typed stays.
export function Fresh({ children }: { children: React.ReactNode }) {
  return <Fragment key={useRouter().bfcacheId}>{children}</Fragment>
}
