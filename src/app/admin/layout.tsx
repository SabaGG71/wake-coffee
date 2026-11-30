import type { Metadata } from "next"

// The site editor. Kept out of search engines. Its pages wear the editor's
// own look (EditorShell); the preview of the site inside it wears the site's.
export const metadata: Metadata = {
  title: { default: "Site editor · Wake Mobile Café", template: "%s · Wake site editor" },
  robots: { index: false, follow: false },
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children
}
