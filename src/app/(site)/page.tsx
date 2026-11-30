import { JsonLd } from "@/components/json-ld"
import { HomeBody } from "@/components/page-bodies"
import { pageMetadata } from "@/cms/seo"

export function generateMetadata() {
  return pageMetadata("home")
}

export default function Home() {
  return (
    <>
      <JsonLd />
      <HomeBody />
    </>
  )
}
