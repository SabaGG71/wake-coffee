import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/logo"
import { MobileNav } from "@/components/site/mobile-nav"
import { siteNav } from "@/content/site"
import { resolveHref } from "@/cms/paths"
import { sectionOf, type Rows, type Site } from "@/cms/rows"

export function Header({ rows, site: { paths, home } }: { rows: Rows; site: Site }) {
  const nav = siteNav(home).map((item) => ({ ...item, href: resolveHref(item.href, paths) }))
  // Mirrors the "Wake Mobile Café ↗" pill on Adam's Wake header, but scrolls
  // to the family block under the hero: the site links nowhere else.
  const wake = home.includes("home.family") ? { label: sectionOf(rows, "home.family").brands[0]?.name ?? "Wake Coffee & Kitchen", href: "/#family" } : null

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="shell flex h-[4.75rem] items-center gap-3 lg:gap-8">
        <Link href="/" aria-label="Wake Mobile Café home" className="mr-auto">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[15px] font-semibold text-ink transition-colors hover:text-teal-deep"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* The two buttons sit together, set well apart from the nav links. */}
        <div className="flex items-center gap-2.5 lg:ml-2 xl:ml-4">
          {wake && (
            <Link
              href={wake.href}
              className="hidden h-12 items-center rounded-xl border border-teal px-4 text-[15px] font-semibold text-teal-deep transition-colors hover:bg-mint xl:inline-flex"
            >
              {wake.label}
            </Link>
          )}
          <Button asChild size="xl" className="h-10 px-4 sm:h-12 sm:px-6">
            <Link href={paths.quote}>Get a quote</Link>
          </Button>
          <MobileNav items={nav} wake={wake} quote={paths.quote} />
        </div>
      </div>
    </header>
  )
}
