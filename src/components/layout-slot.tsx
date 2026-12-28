import { Hero } from "@/components/home/hero"
import { Ticker } from "@/components/home/ticker"
import { Family } from "@/components/home/family"
import { Packages } from "@/components/home/packages"
import { Menu } from "@/components/home/menu"
import { Events } from "@/components/home/events"
import { Gallery } from "@/components/home/gallery"
import { How } from "@/components/home/how"
import { Area } from "@/components/home/area"
import { Reviews } from "@/components/home/reviews"
import { Quote } from "@/components/home/quote"
import { MenuIntro } from "@/components/menu/menu-intro"
import { ClassicsAndTea, Riptides, Seasonal, Signatures } from "@/components/menu/drinks"
import { Kitchen, Mission } from "@/components/menu/kitchen"
import { QuoteDesk } from "@/components/quote/quote-desk"
import { Moments } from "@/components/quote/moments"
import { Block } from "@/components/blocks/block"
import { PageTop } from "@/components/blocks/page-top"
import { isHeaderKey } from "@/cms/layout"

// Every section a page can show, by its layout id (src/cms/layout.ts).
const BUILT_IN: Record<string, () => React.ReactNode | Promise<React.ReactNode>> = {
  "home.hero": Hero,
  "home.ticker": Ticker,
  "home.family": Family,
  "home.packages": Packages,
  "home.menu": Menu,
  "home.events": Events,
  "home.gallery": Gallery,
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

// One section in its place. The wrapper takes no space (display: contents);
// the page editor uses it to move and hide sections. `hidden` only reaches
// here in the editor's preview: the live site leaves hidden sections out.
export function LayoutSlot({ id, fixed, hidden }: { id: string; fixed?: "top" | "bottom"; hidden?: boolean }) {
  const BuiltIn = BUILT_IN[id]
  return (
    <div data-layout-item={id} {...(fixed && { "data-layout-fixed": fixed })} {...(hidden && { "data-layout-hidden": "true" })} className="contents">
      {BuiltIn ? <BuiltIn /> : isHeaderKey(id) ? <PageTop id={id} /> : <Block id={id} />}
    </div>
  )
}
