import Link from "next/link"
import { cn } from "@/lib/utils"

// Small building blocks for the editor, so every page looks the same.

// The editor's background and type. The preview of the site (/admin/preview) goes without it.
export function EditorShell({ children }: { children: React.ReactNode }) {
  return <div className="site-editor min-h-screen bg-[#f4f3ef] font-sans text-ink antialiased">{children}</div>
}

export const btn = {
  base: "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:pointer-events-none disabled:opacity-50",
  primary: "bg-teal-deep text-white hover:bg-[#08574e]",
  secondary: "border border-ink/15 bg-white text-ink hover:border-ink/30 hover:bg-[#faf9f6]",
  quiet: "text-teal-deep hover:bg-mint",
  danger: "text-[#b42318] hover:bg-[#fef3f2]",
}

// Stays at the bottom of the screen (src/app/globals.css keeps the field in use above it).
export function SaveBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="save-bar fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-white/95 backdrop-blur lg:left-64">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">{children}</div>
    </div>
  )
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-ink/10 bg-white shadow-[0_1px_2px_rgba(0,16,27,0.05)]", className)}>
      {children}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: string
  description?: string
  back?: { href: string; label: string }
  actions?: React.ReactNode
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal-deep hover:underline">
            <span aria-hidden>←</span> {back.label}
          </Link>
        )}
        <h1 className="font-heading text-[1.625rem] leading-tight font-semibold tracking-[-0.01em] text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-relaxed text-slate">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

const badges = { neutral: "bg-[#f0eee9] text-slate", edited: "bg-mint text-teal-deep", draft: "bg-[#fdf7e1] text-[#7a5c07] ring-1 ring-[#ecd58c]" }

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof badges; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", badges[tone])}>
      {tone === "edited" && <span className="size-1.5 rounded-full bg-teal" aria-hidden />}
      {children}
    </span>
  )
}

// "3 minutes ago", "yesterday", "Nov 28".
export function timeAgo(iso: string) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return "just now"
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`
  const days = Math.round(hours / 24)
  if (days === 1) return "yesterday"
  if (days < 7) return `${days} days ago`
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
