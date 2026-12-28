import type { MetadataRoute } from "next"
import { absolute } from "@/lib/site-url"

// Everything but the editor, and where the sitemap is.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/admin" }, sitemap: absolute("/sitemap.xml") }
}
