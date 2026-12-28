import { SchemaScript } from "@/components/json-ld"
import { site } from "@/content/site"
import { layoutItemOf } from "@/cms/layout"
import { pathsOf, sectionOf, shownOn, type Rows } from "@/cms/rows"
import type { SectionKey } from "@/cms/sections"
import { businessId } from "@/cms/schema"
import { absolute } from "@/lib/site-url"

type Item = { name: string; line?: string }

// schema.org Menu built from the same lists the page shows, without the hidden
// ones. No prices, like the page.
export function MenuJsonLd({ rows }: { rows: Rows }) {
  const signatures = sectionOf(rows, "menu.signatures")
  const classics = sectionOf(rows, "menu.classics")
  const tea = sectionOf(rows, "menu.tea")
  const riptides = sectionOf(rows, "menu.riptides")
  const seasonal = sectionOf(rows, "menu.seasonal")
  const salads = sectionOf(rows, "menu.salads")
  const soup = sectionOf(rows, "menu.soup")
  const sandwiches = sectionOf(rows, "menu.sandwiches")
  const shown = shownOn(rows, "menu")
  const item = (i: Item) => ({ "@type": "MenuItem", name: i.name, ...(i.line && { description: i.line }) })
  const section = (key: SectionKey, name: string, items: Item[]) => ({
    "@type": "MenuSection",
    name,
    hasMenuItem: shown.includes(layoutItemOf("menu", key)!) ? items.filter((i) => i.name).map(item) : [],
  })

  const data = {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: `${site.name} catering menu`,
    url: absolute(pathsOf(rows).menu),
    provider: { "@type": "LocalBusiness", name: site.name, "@id": businessId() },
    hasMenuSection: [
      section("menu.signatures", signatures.title, signatures.drinks),
      section("menu.classics", classics.title, classics.drinks.map((d) => ({ name: d.name }))),
      section("menu.tea", tea.title, tea.drinks),
      section("menu.riptides", riptides.title, riptides.flavors),
      section("menu.seasonal", seasonal.eyebrow, seasonal.drinks),
      section("menu.salads", salads.title, salads.dishes),
      section("menu.soup", soup.title, soup.dishes),
      section("menu.sandwiches", sandwiches.title, sandwiches.dishes),
    ].filter((s) => s.hasMenuItem.length),
  }

  return <SchemaScript data={data} />
}
