import { JsonLd } from "@/components/json-ld"
import { PageView } from "@/components/page-view"
import { getRows } from "@/cms/content"
import { pageMetadata } from "@/cms/seo"

export function generateMetadata() {
  return pageMetadata("home")
}

export default async function Home() {
  const rows = await getRows()
  return (
    <>
      <JsonLd rows={rows} />
      <PageView rows={rows} page="home" />
    </>
  )
}
