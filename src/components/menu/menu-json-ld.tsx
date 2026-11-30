import { site } from "@/content/site"
import { getPaths, getSection } from "@/cms/content"

type Item = { name: string; line?: string }

// schema.org Menu built from the same lists the page shows. No prices, like the page.
export async function MenuJsonLd() {
  const paths = await getPaths()
  const [signatures, classics, tea, riptides, seasonal, salads, soup, sandwiches] = await Promise.all([
    getSection("menu.signatures"),
    getSection("menu.classics"),
    getSection("menu.tea"),
    getSection("menu.riptides"),
    getSection("menu.seasonal"),
    getSection("menu.salads"),
    getSection("menu.soup"),
    getSection("menu.sandwiches"),
  ])
  const absolute = (path: string) => (site.url ? new URL(path, site.url).toString() : undefined)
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
    url: absolute(paths.menu),
    provider: { "@type": "LocalBusiness", name: site.name, "@id": absolute("/#business") },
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

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}
