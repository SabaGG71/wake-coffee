"use client"

import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { PageView } from "@/components/page-view"
import { SiteFrame } from "@/components/site/site-frame"
import type { LayoutPage } from "@/cms/layout"
import type { Rows } from "@/cms/rows"

// A page of the site inside the editor. "Edit on the page" hands it the content
// with every change, saved or not, and it draws the page again from that, with
// the same components as the site.

export const READY = "data-cms-ready"

export type Shown = {
  rows: Rows
  // Counts up for a section that has to be drawn from scratch: typing on the
  // page can change what React thinks is there.
  versions?: Record<string, number>
}

export type LiveFrame = { page: LayoutPage; show: (next: Shown) => void }

declare global {
  interface Window {
    cmsFrame?: LiveFrame
  }
}

export function LivePage({ rows, page }: { rows: Rows; page: LayoutPage }) {
  const [shown, setShown] = useState<Shown>({ rows })

  // Tells the editor that React is done with the page, so it can start on it.
  useEffect(() => {
    window.cmsFrame = { page, show: (next) => flushSync(() => setShown(next)) }
    document.documentElement.setAttribute(READY, "")
    // Right after this, not in it: React can't draw the page again from an effect.
    queueMicrotask(() => window.parent.dispatchEvent(new Event(READY)))
  }, [page])

  return (
    <SiteFrame rows={shown.rows}>
      <PageView rows={shown.rows} page={page} editing versions={shown.versions} />
    </SiteFrame>
  )
}
