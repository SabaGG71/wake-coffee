import { SiteFrame } from "@/components/site/site-frame"

// The public site. The editor (/admin) has its own layout.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteFrame>{children}</SiteFrame>
}
