import type { Metadata } from "next"
import { listUploads } from "@/cms/media"
import { db } from "@/db"
import { PhotoLibrary } from "@/components/admin/photo-library"
import { Screen } from "@/components/admin/screen"
import { PageHeader } from "@/components/admin/ui"

export const metadata: Metadata = { title: "Photos" }

async function Photos() {
  return <PhotoLibrary initial={db ? await listUploads() : []} />
}

export default function PhotosScreen() {
  return (
    <>
      <PageHeader
        title="Photos"
        description="Upload photos once, then use them anywhere on the site. Write a short line about what each one shows: Google reads it."
      />
      <Screen>
        <Photos />
      </Screen>
    </>
  )
}
