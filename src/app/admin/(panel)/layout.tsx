import { Suspense } from "react"
import { Sidebar } from "@/components/admin/sidebar"
import { readPages } from "@/cms/content"
import { requireEditor } from "@/cms/session"
import { EditorShell } from "@/components/admin/ui"

// The menu lists the pages made in the editor. If the database doesn't answer,
// everything else in it still works.
async function EditorMenu() {
  await requireEditor()
  const pages = await readPages().catch(() => [])
  return <Sidebar pages={pages.map(({ key, name, status }) => ({ key, name, status }))} />
}

// The menu, and the open screen beside it. Each screen checks who's signed in
// itself (src/components/admin/screen.tsx).
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <EditorShell>
      <a href="#screen" className="sr-only z-50 rounded-lg bg-teal-deep px-4 py-2.5 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip the menu
      </a>
      <Suspense fallback={<div className="h-16 border-b border-ink/10 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:h-auto lg:w-64 lg:border-r lg:border-b-0" />}>
        <EditorMenu />
      </Suspense>
      <div className="lg:pl-64">
        <main id="screen" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 lg:py-10 outline-none">{children}</main>
      </div>
    </EditorShell>
  )
}
