import type { Metadata } from "next"
import { listUploads } from "@/cms/media"
import { db } from "@/db"
import { PhotoLibrary } from "@/components/admin/photo-library"
import { PageHeader } from "@/components/admin/ui"

export const metadata: Metadata = { title: "Photos" }

export default async function PhotosPage() {
  const uploads = db ? await listUploads() : []
  return (
    <>
      <PageHeader
        title="Photos"
        description="Upload photos once, then use them anywhere on the site. Write a short line about what each one shows: Google reads it."
      />
      <PhotoLibrary initial={uploads} />
    </>
  )
}
