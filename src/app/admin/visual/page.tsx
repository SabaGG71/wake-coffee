import { Suspense } from "react"
import type { Metadata } from "next"
import { readPages } from "@/cms/content"
import { requireEditor } from "@/cms/session"
import { VisualEditor } from "@/components/admin/visual-editor"
import { EditorShell } from "@/components/admin/ui"

export const metadata: Metadata = { title: "Edit on the page" }

// Full screen, no sidebar. Checks the session behind <Suspense> like every editor page.
async function Guarded() {
  await requireEditor()
  const pages = await readPages()
  return <VisualEditor made={pages.map(({ key, name, status }) => ({ key, name, status }))} />
}

export default function VisualPage() {
  return (
    <EditorShell>
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-sm text-slate">Opening the page…</div>}>
        <Guarded />
      </Suspense>
    </EditorShell>
  )
}
