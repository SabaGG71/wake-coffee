"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import { ExternalLinkIcon, FileTextIcon, HomeIcon, ImageIcon, LayoutGridIcon, LogOutIcon, MenuIcon, MousePointerClickIcon, PlusIcon, ReceiptTextIcon, SettingsIcon, UtensilsIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { logout } from "@/app/admin/actions"
import type { PageInfo } from "@/cms/pages"

export type SidebarPage = Pick<PageInfo, "key" | "name" | "status">
type NavItem = { href: string; label: string; icon: typeof HomeIcon; exact?: boolean; draft?: boolean }

// The built-in pages, then the ones made in the editor, then the rest.
const navFor = (pages: SidebarPage[]): NavItem[] => [
  { href: "/admin", label: "Overview", icon: LayoutGridIcon, exact: true },
  { href: "/admin/visual", label: "Edit on the page", icon: MousePointerClickIcon },
  { href: "/admin/pages/home", label: "Home page", icon: HomeIcon },
  { href: "/admin/pages/menu", label: "Menu page", icon: UtensilsIcon },
  { href: "/admin/pages/quote", label: "Quote page", icon: ReceiptTextIcon },
  ...pages.map((page) => ({ href: `/admin/pages/${page.key}`, label: page.name, icon: FileTextIcon, draft: page.status === "draft" })),
  { href: "/admin/pages/new", label: "New page", icon: PlusIcon },
  { href: "/admin/photos", label: "Photos", icon: ImageIcon },
  { href: "/admin/pages/settings", label: "Site settings", icon: SettingsIcon },
]

// Which page a section editor belongs to, so its sidebar item stays lit.
function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href
  if (pathname.startsWith(href)) return true
  const editing = /^\/admin\/edit\/([a-z]+)\./.exec(pathname)
  return Boolean(editing && href === `/admin/pages/${editing[1]}`)
}

// The menu can wake up after the first click, when another screen is open than
// the one it was drawn for. So it marks the open one only once it's awake.
const never = () => () => {}
const useAwake = () => useSyncExternalStore(never, () => true, () => false)

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-3 px-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/mascot.w384.webp" alt="" width={32} height={36} className="h-9 w-auto" />
      <span className="leading-tight">
        <span className="block font-heading text-[0.9375rem] font-semibold text-ink">Wake Mobile Café</span>
        <span className="block text-xs text-slate">Site editor</span>
      </span>
    </Link>
  )
}

function Nav({ pages, onNavigate }: { pages: SidebarPage[]; onNavigate?: () => void }) {
  const pathname = usePathname()
  const awake = useAwake()
  return (
    <nav aria-label="Editor" className="mt-8 mb-4 flex min-h-0 flex-col gap-0.5 overflow-y-auto">
      {navFor(pages).map((item) => {
        const active = awake && isActive(pathname, item.href, item.exact)
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium transition-colors",
              active ? "bg-mint text-teal-deep" : "text-slate hover:bg-[#f0eee9] hover:text-ink",
            )}
          >
            <item.icon className="size-[1.125rem] shrink-0" aria-hidden />
            <span className="min-w-0 truncate">{item.label}</span>
            {item.draft && <span className="ml-auto shrink-0 text-xs font-normal text-slate/80">Draft</span>}
          </Link>
        )
      })}
    </nav>
  )
}

function Footer() {
  return (
    <div className="mt-auto flex flex-col gap-0.5 border-t border-ink/10 pt-4">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-10 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium text-slate transition-colors hover:bg-[#f0eee9] hover:text-ink"
      >
        <ExternalLinkIcon className="size-[1.125rem]" aria-hidden />
        View the site
      </a>
      <form action={logout}>
        <button
          type="submit"
          className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium text-slate transition-colors hover:bg-[#f0eee9] hover:text-ink"
        >
          <LogOutIcon className="size-[1.125rem]" aria-hidden />
          Sign out
        </button>
      </form>
    </div>
  )
}

export function Sidebar({ pages }: { pages: SidebarPage[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {/* Desktop: a fixed column. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink/10 bg-white px-4 py-6 lg:flex">
        <Brand />
        <Nav pages={pages} />
        <Footer />
      </aside>

      {/* Phones and tablets: a top bar with a menu button. */}
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink/10 bg-white px-4 lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-[#f0eee9]"
          aria-label="Open the editor menu"
        >
          <MenuIcon className="size-5" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-ink/30" aria-label="Close the menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white px-4 py-6 shadow-xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-[#f0eee9]"
                aria-label="Close the menu"
              >
                <XIcon className="size-5" />
              </button>
            </div>
            <Nav pages={pages} onNavigate={() => setOpen(false)} />
            <Footer />
          </aside>
        </div>
      )}
    </>
  )
}
