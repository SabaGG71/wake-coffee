import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { colorCssOf, siteOf, type Rows } from "@/cms/rows"

// Header, page and footer: the public site (live), and the editor's preview of it.
export function SiteFrame({ rows, live, children }: { rows: Rows; live?: boolean; children: React.ReactNode }) {
  const site = siteOf(rows)
  const colors = colorCssOf(rows)
  return (
    <>
      {/* Text colors chosen in the editor ("Edit on the page"). */}
      {colors && <style data-cms-colors="" dangerouslySetInnerHTML={{ __html: colors }} />}
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Header rows={rows} site={site} />
      <main id="main" className="flex-1" data-live={live || undefined}>
        {children}
      </main>
      <Footer rows={rows} site={site} />
    </>
  )
}
