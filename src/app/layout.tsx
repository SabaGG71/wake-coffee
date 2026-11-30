import type { Metadata } from "next"
import { Caveat, Poppins, Work_Sans } from "next/font/google"
import { site } from "@/content/site"
import "./globals.css"

// Poppins and Work Sans are the pair Adam used in the Wake design. Caveat
// stands in for the brand's Beloved Script, used once.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
})

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
})

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
})

// Page titles and descriptions come from the editor (Site settings → Google
// and sharing), set in each page's generateMetadata.
export const metadata: Metadata = {
  // TODO: absolute URLs (canonical, OG image) resolve once site.url is set.
  ...(site.url && { metadataBase: new URL(site.url) }),
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} ${workSans.variable} ${caveat.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  )
}
