import { SchemaScript } from "@/components/json-ld"
import { site } from "@/content/site"
import { pathsOf, sectionOf, type Rows } from "@/cms/rows"
import { businessId } from "@/cms/schema"
import { absolute } from "@/lib/site-url"

type Item = { name: string; line?: string }

// schema.org Menu built from the same lists the page shows. No prices, like the page.
export function MenuJsonLd({ rows }: { rows: Rows }) {
  const signatures = sectionOf(rows, "menu.signatures")
  const classics = sectionOf(rows, "menu.classics")
  const tea = sectionOf(rows, "menu.tea")
  const riptides = sectionOf(rows, "menu.riptides")
  const seasonal = sectionOf(rows, "menu.seasonal")
  const salads = sectionOf(rows, "menu.salads")
  const soup = sectionOf(rows, "menu.soup")
  const sandwiches = sectionOf(rows, "menu.sandwiches")
  const item = (i: Item) => ({ "@type": "MenuItem", name: i.name, ...(i.line && { description: i.line }) })
  const section = (name: string, items: Item[]) => ({
    "@type": "MenuSection",
    name,
    hasMenuItem: items.filter((i) => i.name).map(item),
  })

  const data = {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: `${site.name} catering menu`,
    url: absolute(pathsOf(rows).menu),
    provider: { "@type": "LocalBusiness", name: site.name, "@id": businessId() },
    hasMenuSection: [
      section(signatures.title, signatures.drinks),
      section(classics.title, classics.drinks.map((d) => ({ name: d.name }))),
      section(tea.title, tea.drinks),
      section(riptides.title, riptides.flavors),
      section(seasonal.eyebrow, seasonal.drinks),
      section(salads.title, salads.dishes),
      section(soup.title, soup.dishes),
      section(sandwiches.title, sandwiches.dishes),
    ].filter((s) => s.hasMenuItem.length),
  }

  return <SchemaScript data={data} />
}
