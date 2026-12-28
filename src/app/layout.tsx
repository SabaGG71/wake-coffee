import type { Metadata } from "next"
import { Caveat, Poppins, Work_Sans } from "next/font/google"
import { siteUrl } from "@/lib/site-url"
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
  // Makes canonical links and shared photos whole URLs.
  metadataBase: new URL(siteUrl()),
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  // data-scroll-behavior: links scroll smoothly within a page, but a new page
  // opens at its top right away.
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${poppins.variable} ${workSans.variable} ${caveat.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  )
}
