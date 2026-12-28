import { Suspense } from "react"
import type { Metadata } from "next"
import { readRows } from "@/cms/content"
import { requireEditor } from "@/cms/session"
import { Fresh } from "@/components/admin/fresh"
import { VisualEditor } from "@/components/admin/visual-editor"
import { EditorShell } from "@/components/admin/ui"

export const metadata: Metadata = { title: "Edit on the page" }

// Full screen, no sidebar. Checks the session behind <Suspense> like every editor page.
async function Guarded() {
  await requireEditor()
  return <VisualEditor rows={await readRows()} />
}

export default function VisualPage() {
  return (
    <EditorShell>
      <Fresh>
        <Suspense fallback={<div className="flex h-screen items-center justify-center text-sm text-slate">Opening the page…</div>}>
          <Guarded />
        </Suspense>
      </Fresh>
    </EditorShell>
  )
}
