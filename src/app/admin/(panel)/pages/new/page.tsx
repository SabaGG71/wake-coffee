import type { Metadata } from "next"
import { readBuiltInSlugs, readPages } from "@/cms/content"
import { isCustomPage } from "@/cms/layout"
import { db } from "@/db"
import { siteUrl } from "@/lib/site-url"
import { NewPage } from "@/components/admin/new-page"
import { Card, PageHeader } from "@/components/admin/ui"

export const metadata: Metadata = { title: "New page" }

// ?copy=page.1a2b3c4d starts with "a copy of" that page chosen.
export default async function NewPageScreen({ searchParams }: { searchParams: Promise<{ copy?: string | string[] }> }) {
  const [{ copy }, pages, builtIn] = await Promise.all([searchParams, readPages(), readBuiltInSlugs()])
  return (
    <>
      <PageHeader
        back={{ href: "/admin", label: "Overview" }}
        title="New page"
        description="For a service or an event type you want people to find. It starts as a draft, and nobody sees it until you publish it."
      />
      {db ? (
        <NewPage
          pages={pages.map(({ key, name, slug, status }) => ({ key, name, slug, status }))}
          builtIn={builtIn}
          host={new URL(siteUrl()).host}
          copy={isCustomPage(copy) && pages.some((page) => page.key === copy) ? copy : null}
        />
      ) : (
        <Card className="p-5 text-[0.9375rem] text-slate">The database isn’t connected (DATABASE_URL is missing), so pages can’t be added yet.</Card>
      )}
    </>
  )
}
