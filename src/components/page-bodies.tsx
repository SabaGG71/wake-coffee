import { MenuNav } from "@/components/menu/menu-nav"
import { LayoutSlot } from "@/components/layout-slot"
import { getLayout, getSection } from "@/cms/content"
import { headerKeyOf, type LayoutItem } from "@/cms/layout"
import type { CustomPage } from "@/cms/types"

// What each page shows between the header and the footer: its fixed first
// section, then the sections in the order set in the editor. The editor's
// preview (/admin/preview) also renders the hidden ones, marked, so they can
// be filled in before they go live.

function Slots({ items }: { items: LayoutItem[] }) {
  return items.map((item) => <LayoutSlot key={item.id} id={item.id} hidden={item.hidden} />)
}

export async function HomeBody({ preview = false }: { preview?: boolean }) {
  const items = await getLayout("home", preview)
  return (
    <>
      <LayoutSlot id="home.hero" fixed="top" />
      <Slots items={items} />
    </>
  )
}

export async function MenuBody({ preview = false }: { preview?: boolean }) {
  const [items, signatures, classics, tea, riptides, seasonal, salads, soup, sandwiches] = await Promise.all([
    getLayout("menu", preview),
    getSection("menu.signatures"),
    getSection("menu.classics"),
    getSection("menu.tea"),
    getSection("menu.riptides"),
    getSection("menu.seasonal"),
    getSection("menu.salads"),
    getSection("menu.soup"),
    getSection("menu.sandwiches"),
  ])

  // The sticky section bar: the shown sections, in the page's order, named
  // after the headings set in the editor.
  const nav: Record<string, { group: string; links: { id: string; label: string }[] }> = {
    "menu.signatures": { group: "Drinks", links: [{ id: "signatures", label: signatures.navLabel }] },
    "menu.classics": {
      group: "Drinks",
      links: [
        { id: "classics", label: classics.title },
        { id: "tea", label: tea.title },
      ],
    },
    "menu.riptides": { group: "Drinks", links: [{ id: "riptides", label: riptides.title }] },
    "menu.seasonal": { group: "Drinks", links: seasonal.drinks.length ? [{ id: "seasonal", label: seasonal.navLabel }] : [] },
    "menu.kitchen": {
      group: "Food",
      links: [
        { id: "salads", label: salads.title },
        { id: "soup", label: soup.title },
        { id: "sandwiches", label: sandwiches.title },
      ],
    },
  }
  const groups: { label: string; items: { id: string; label: string }[] }[] = []
  for (const item of items) {
    const entry = nav[item.id]
    if (item.hidden || !entry?.links.length) continue
    let group = groups.find((g) => g.label === entry.group)
    if (!group) groups.push((group = { label: entry.group, items: [] }))
    group.items.push(...entry.links)
  }

  return (
    <>
      <LayoutSlot id="menu.intro" fixed="top" />
      {/* The section bar only sticks while the menu is on screen, never over the quote form. */}
      <div>
        {groups.length > 0 && <MenuNav groups={groups} />}
        <Slots items={items} />
      </div>
      <LayoutSlot id="home.quote" fixed="bottom" />
    </>
  )
}

// A page made in the editor: its heading, the sections added to it, and the
// same quote form as on the home page.
export async function CustomBody({ page, preview = false }: { page: CustomPage; preview?: boolean }) {
  const items = await getLayout(page, preview)
  return (
    <>
      <LayoutSlot id={headerKeyOf(page)} fixed="top" />
      <Slots items={items} />
      <LayoutSlot id="home.quote" fixed="bottom" />
    </>
  )
}

export async function QuoteBody({ preview = false }: { preview?: boolean }) {
  const items = await getLayout("quote", preview)
  return (
    <>
      <LayoutSlot id="quote.desk" fixed="top" />
      <Slots items={items} />
    </>
  )
}
