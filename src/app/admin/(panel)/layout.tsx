import { Suspense } from "react"
import { Sidebar } from "@/components/admin/sidebar"
import { readPages } from "@/cms/content"
import { requireEditor } from "@/cms/session"
import { EditorShell } from "@/components/admin/ui"

// Checks the session before any editor page renders. It reads the request's
// cookie, so it sits behind <Suspense> (Next 16 Cache Components).
async function Guard({ children }: { children: React.ReactNode }) {
  await requireEditor()
  return <>{children}</>
}

// The menu lists the pages made in the editor. If the database doesn't answer,
// everything else in it still works.
async function EditorMenu() {
  await requireEditor()
  const pages = await readPages().catch(() => [])
  return <Sidebar pages={pages.map(({ key, name, status }) => ({ key, name, status }))} />
}

function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Loading">
      <div className="h-8 w-56 rounded-lg bg-ink/[0.06]" />
      <div className="h-4 w-96 max-w-full rounded bg-ink/[0.05]" />
      <div className="mt-8 h-40 rounded-xl bg-ink/[0.05]" />
      <div className="h-40 rounded-xl bg-ink/[0.05]" />
    </div>
  )
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <EditorShell>
      <Suspense fallback={<div className="h-16 border-b border-ink/10 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:h-auto lg:w-64 lg:border-r lg:border-b-0" />}>
        <EditorMenu />
      </Suspense>
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 lg:py-10">
          <Suspense fallback={<Loading />}>
            <Guard>{children}</Guard>
          </Suspense>
        </main>
      </div>
    </EditorShell>
  )
}
