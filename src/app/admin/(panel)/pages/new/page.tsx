import type { Metadata } from "next"
import { readBuiltInSlugs, readPages } from "@/cms/content"
import { isCustomPage, isLayoutPage } from "@/cms/layout"
import { db } from "@/db"
import { siteUrl } from "@/lib/site-url"
import { NewPage } from "@/components/admin/new-page"
import { Screen } from "@/components/admin/screen"
import { Card, PageHeader } from "@/components/admin/ui"

export const metadata: Metadata = { title: "New page" }

type Props = { searchParams: Promise<{ copy?: string | string[] }> }

export default function NewPageScreen({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        back={{ href: "/admin", label: "Overview" }}
        title="New page"
        description="For a service or an event type you want people to find. It starts as a draft, and nobody sees it until you publish it."
      />
      <Screen>
        <Form searchParams={searchParams} />
      </Screen>
    </>
  )
}

// ?copy=page.1a2b3c4d, or ?copy=home, starts with "a copy of" that page chosen.
async function Form({ searchParams }: Props) {
  if (!db) return <Card className="p-5 text-[0.9375rem] text-slate">The database isn’t connected (DATABASE_URL is missing), so pages can’t be added yet.</Card>

  const [{ copy }, pages, builtIn] = await Promise.all([searchParams, readPages(), readBuiltInSlugs()])
  return (
    <NewPage
      pages={pages.map(({ key, name, slug, status }) => ({ key, name, slug, status }))}
      builtIn={builtIn}
      host={new URL(siteUrl()).host}
      copy={isLayoutPage(copy) && (!isCustomPage(copy) || pages.some((page) => page.key === copy)) ? copy : null}
    />
  )
}
