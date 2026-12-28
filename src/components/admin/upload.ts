"use client"

import { uploadPhoto } from "@/app/admin/actions"
import { reach } from "@/components/admin/reach"

const MAX_SIDE = 2400

// Shrinks a photo in the browser before it's sent (phone photos are often
// 4-8 MB; Vercel takes at most 4.5 MB per request). The browser turns it the
// right way up from its camera data while drawing it.
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size < 3_000_000) {
      bitmap.close()
      return file
    }
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext("2d")!
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88))
    return blob ?? file
  } catch {
    // HEIC and other formats the browser can't draw: send as is, the server reads it.
    return file
  }
}

export async function uploadImage(file: File, alt = "") {
  const blob = await shrink(file)
  if (blob.size > 4_000_000) throw new Error("That photo is too large. Try a smaller one (under 4 MB).")
  const form = new FormData()
  const name = file.name.replace(/\.[a-z0-9]+$/i, "") + (blob === file ? "" : ".jpg")
  form.append("file", new File([blob], name || "photo.jpg", { type: blob.type || file.type }))
  form.append("alt", alt)
  const result = await reach(uploadPhoto(form))
  if (!result.ok) throw new Error(result.error)
  return result.data
}
