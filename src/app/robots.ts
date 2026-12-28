import type { MetadataRoute } from "next"
import { absolute } from "@/lib/site-url"

// Everything but the editor, and where the sitemap is. Two lines for the editor:
// "/admin" alone would also keep Google out of "/administrative-professionals-day".
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin$", "/admin/"] }, sitemap: absolute("/sitemap.xml") }
}
