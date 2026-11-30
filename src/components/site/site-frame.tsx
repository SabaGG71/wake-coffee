import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { getColorCss } from "@/cms/content"

// Header, page and footer: the public site, and the editor's preview of it.
export async function SiteFrame({ children }: { children: React.ReactNode }) {
  const colors = await getColorCss()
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
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  )
}
