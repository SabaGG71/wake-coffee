import { Suspense } from "react"
import type { Metadata } from "next"
import { LoginForm } from "@/components/admin/login-form"
import { EditorShell } from "@/components/admin/ui"

export const metadata: Metadata = { title: "Sign in" }

export default function LoginPage() {
  return (
    <EditorShell>
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-[25rem]">
          <div className="mb-8 flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mascot.w384.webp" alt="" width={57} height={64} className="h-16 w-auto" />
            <h1 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.01em] text-ink">Wake site editor</h1>
            <p className="mt-1.5 text-[0.9375rem] text-slate">Sign in to change the text and photos on the site.</p>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-[0_1px_2px_rgba(0,16,27,0.05),0_12px_32px_-12px_rgba(0,16,27,0.12)] sm:p-8">
            <Suspense>
              <LoginForm />
            </Suspense>
          </div>
          <p className="mt-6 text-center text-xs text-slate/80">Wake Mobile Café · A Wake Coffee &amp; Kitchen brand</p>
        </div>
      </div>
    </EditorShell>
  )
}
