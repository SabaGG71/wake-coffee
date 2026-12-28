import { Suspense } from "react"
import { requireEditor } from "@/cms/session"
import { Fresh } from "@/components/admin/fresh"

async function Guard({ children }: { children: React.ReactNode }) {
  await requireEditor()
  return <>{children}</>
}

// What a screen of the editor shows once its data is here. The screen opens at
// once and shows `waiting` until then. Every screen has its own: the layout
// around them isn't run again on the way from one to the next, so it can't show
// that something is loading, or check who's signed in.
export function Screen({ waiting = <Waiting />, children }: { waiting?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Fresh>
      <Suspense fallback={waiting}>
        <Guard>{children}</Guard>
      </Suspense>
    </Fresh>
  )
}

// The shape of a screen in grey. `title` for one whose heading isn't known yet either.
export function Waiting({ title = false }: { title?: boolean }) {
  return (
    <div className="motion-safe:animate-pulse">
      <p className="sr-only">Loading…</p>
      {title && (
        <div className="mb-8">
          <div className="h-8 w-56 rounded-lg bg-ink/[0.06]" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-ink/[0.05]" />
        </div>
      )}
      <div className="h-40 rounded-xl bg-ink/[0.05]" />
      <div className="mt-4 h-40 rounded-xl bg-ink/[0.05]" />
    </div>
  )
}
