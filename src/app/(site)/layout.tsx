import { SiteFrame } from "@/components/site/site-frame"
import { getRows } from "@/cms/content"

// The public site. The editor (/admin) has its own layout.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteFrame live rows={await getRows()}>{children}</SiteFrame>
}
