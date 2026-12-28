import type { ComponentType } from "react"
import { Cta } from "@/components/blocks/cta"
import { Faq } from "@/components/blocks/faq"
import { Gallery, HomeGallery } from "@/components/blocks/gallery"
import { Names } from "@/components/blocks/names"
import { OwnCode } from "@/components/blocks/own-code"
import { Points } from "@/components/blocks/points"
import { Reviews } from "@/components/blocks/reviews"
import { Mission, Statement } from "@/components/blocks/statement"
import { Table } from "@/components/blocks/table"
import { TextPhoto } from "@/components/blocks/text-photo"
import { Hero, PageTop, formOnTop } from "@/components/blocks/top"
import { Area } from "@/components/home/area"
import { Events } from "@/components/home/events"
import { Family } from "@/components/home/family"
import { How } from "@/components/home/how"
import { Menu } from "@/components/home/menu"
import { Packages } from "@/components/home/packages"
import { Quote } from "@/components/home/quote"
import { Ticker } from "@/components/home/ticker"
import { ClassicsAndTea, Riptides, Seasonal, Signatures } from "@/components/menu/drinks"
import { Kitchen } from "@/components/menu/kitchen"
import { MenuIntro } from "@/components/menu/menu-intro"
import { MenuNav, type MenuNavGroup } from "@/components/menu/menu-nav"
import { Moments } from "@/components/quote/moments"
import { QuoteDesk } from "@/components/quote/quote-desk"
import type { Part } from "@/components/section"
import { partsOf, type BlockTypeKey, type OwnType } from "@/cms/blocks"
import { isHeaderKey, layoutOf, type LayoutItem, type LayoutPage } from "@/cms/layout"
import { blockOf, headerOf, itemsOf, sectionOf, siteOf, type Rows, type Site } from "@/cms/rows"
import type { SectionKey } from "@/cms/sections"
import type { Row } from "@/cms/types"

// A whole page between the header and the footer, drawn from the stored rows
// (src/cms/rows.ts). The site draws it on the server; the editor draws the same
// thing in the browser with every change, with the hidden sections in it.

type View = ComponentType<{ k: string; s: never; site: Site; parts: never }>

// Every section a page can show: the templates by their name, the site's own
// sections by their key.
const VIEWS: Partial<Record<OwnType | SectionKey, View>> = {
  textPhoto: TextPhoto,
  reviews: Reviews,
  cards: Points,
  gallery: Gallery,
  faq: Faq,
  cta: Cta,
  statement: Statement,
  names: Names,
  table: Table,
  code: OwnCode,
  "home.hero": Hero,
  "home.ticker": Ticker,
  "home.family": Family,
  "home.packages": Packages,
  "home.menu": Menu,
  "home.events": Events,
  "home.gallery": HomeGallery,
  "home.how": How,
  "home.area": Area,
  "home.reviews": Reviews,
  "home.quote": Quote,
  "menu.intro": MenuIntro,
  "menu.signatures": Signatures,
  "menu.classics": ClassicsAndTea,
  "menu.riptides": Riptides,
  "menu.seasonal": Seasonal,
  "menu.mission": Mission,
  "menu.kitchen": Kitchen,
  "quote.desk": QuoteDesk,
  "quote.moments": Moments,
}

// One added section, or a small picture of a template.
export function BlockView({ id, type, data, site }: { id: string; type: BlockTypeKey; data: Row; site: Site }) {
  const View = VIEWS[type]!
  const parts = Object.fromEntries(partsOf(type).map(({ name }): [string, Part<unknown>] => [name, { k: `${id}:${name}`, s: data[name] }]))
  return <View k={id} s={data as never} site={site} parts={parts as never} />
}

export function SectionView({ rows, id, site }: { rows: Rows; id: string; site: Site }) {
  if (isHeaderKey(id)) return <PageTop k={id} s={headerOf(rows, id)} site={site} />
  const View = VIEWS[id as SectionKey]
  if (View) {
    const parts = Object.fromEntries(partsOf(id).map(({ key, name }): [string, Part<unknown>] => [name, { k: key, s: sectionOf(rows, key) }]))
    return <View k={id} s={sectionOf(rows, id as SectionKey) as never} site={site} parts={parts as never} />
  }
  const block = blockOf(rows, id)
  return block && <BlockView id={id} type={block.type} data={block.data} site={site} />
}

// One section in its place. The wrapper takes no space (display: contents); the
// page editor uses it to move and hide sections. `hidden` only reaches here in
// the editor: the live site leaves hidden sections out.
function Slot({ rows, id, site, fixed, hidden }: { rows: Rows; id: string; site: Site; fixed?: "top" | "bottom"; hidden?: boolean }) {
  return (
    <div data-layout-item={id} {...(fixed && { "data-layout-fixed": fixed })} {...(hidden && { "data-layout-hidden": "true" })} className="contents">
      <SectionView rows={rows} id={id} site={site} />
    </div>
  )
}

// `versions` count how often the editor had to draw a section from scratch.
export function PageView({ rows, page, editing, versions }: { rows: Rows; page: LayoutPage; editing?: boolean; versions?: Record<string, number> }) {
  const site = siteOf(rows, { editing })
  const items = itemsOf(rows, page).filter((item) => editing || !item.hidden)
  const { top, bottom } = layoutOf(page)
  const formAbove = formOnTop(isHeaderKey(top) ? headerOf(rows, top) : page === "home" ? sectionOf(rows, "home.hero") : {})
  const groups = page === "menu" ? menuGroups(rows, items) : []
  const slot = (id: string, extra?: { fixed?: "top" | "bottom"; hidden?: boolean }) => (
    // With the quote form at the top of the page, the box with the same form at
    // the end would only repeat it.
    id === "home.quote" && formAbove ? null : <Slot key={`${id} ${versions?.[id] ?? 0}`} rows={rows} id={id} site={site} {...extra} />
  )

  return (
    <>
      {slot(top, { fixed: "top" })}
      {/* The section bar only sticks while the menu is on screen, never over the quote form. */}
      <div {...(editing && { "data-layout-list": "" })}>
        {groups.length > 0 && <MenuNav groups={groups} />}
        {items.map((item) => slot(item.id, { hidden: item.hidden }))}
      </div>
      {bottom && slot(bottom, { fixed: "bottom" })}
    </>
  )
}

// The sticky section bar of the menu page: the shown sections, in the page's
// order, named after the headings set in the editor.
function menuGroups(rows: Rows, items: LayoutItem[]): MenuNavGroup[] {
  const signatures = sectionOf(rows, "menu.signatures")
  const seasonal = sectionOf(rows, "menu.seasonal")
  const titled = (id: string, key: "menu.classics" | "menu.tea" | "menu.riptides" | "menu.salads" | "menu.soup" | "menu.sandwiches") => ({
    id,
    label: sectionOf(rows, key).title as string,
  })
  const nav: Record<string, { group: string; links: { id: string; label: string }[] }> = {
    "menu.signatures": { group: "Drinks", links: [{ id: "signatures", label: signatures.navLabel }] },
    "menu.classics": { group: "Drinks", links: [titled("classics", "menu.classics"), titled("tea", "menu.tea")] },
    "menu.riptides": { group: "Drinks", links: [titled("riptides", "menu.riptides")] },
    "menu.seasonal": { group: "Drinks", links: seasonal.drinks.length ? [{ id: "seasonal", label: seasonal.navLabel }] : [] },
    "menu.kitchen": { group: "Food", links: [titled("salads", "menu.salads"), titled("soup", "menu.soup"), titled("sandwiches", "menu.sandwiches")] },
  }
  const groups: MenuNavGroup[] = []
  for (const item of items) {
    const entry = nav[item.id]
    if (item.hidden || !entry?.links.length) continue
    let group = groups.find((g) => g.label === entry.group)
    if (!group) groups.push((group = { label: entry.group, items: [] }))
    group.items.push(...entry.links)
  }
  return groups
}
