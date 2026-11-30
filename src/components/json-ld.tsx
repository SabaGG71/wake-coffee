import { base, towns } from "@/content/area"
import { family, site } from "@/content/site"
import { getSection } from "@/cms/content"
import { richToText } from "@/cms/rich"
import { getContact } from "@/cms/seo"

// LocalBusiness structured data. Image and url join once the
// production domain is set in site.url.
export async function JsonLd() {
  const [contact, pkgs, seo] = await Promise.all([getContact(), getSection("home.packages"), getSection("settings.seo")])
  const absolute = (path: string) => (site.url ? new URL(path, site.url).toString() : undefined)

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": absolute("/#business"),
        name: site.name,
        description: seo.homeDescription,
        url: absolute("/"),
        image: absolute("/photos/wake-coffee-mobile-truck.webp"),
        ...(contact.phoneSchema && { telephone: contact.phoneSchema }),
        ...(contact.email && { email: contact.email }),
        address: {
          "@type": "PostalAddress",
          addressLocality: base.name,
          addressRegion: "NJ",
          addressCountry: "US",
        },
        geo: { "@type": "GeoCoordinates", latitude: base.lat, longitude: base.lng },
        areaServed: [
          { "@type": "AdministrativeArea", name: "Monmouth County, NJ" },
          { "@type": "AdministrativeArea", name: "Ocean County, NJ" },
          ...towns.filter((t) => t.named).map((t) => ({ "@type": "City", name: `${t.name}, NJ` })),
        ],
        ...(contact.instagramUrl && { sameAs: [contact.instagramUrl] }),
        parentOrganization: { "@type": "Organization", name: family[0].name, url: family[0].url },
        // The five packages as named services. No prices until Adam fills them in.
        ...(pkgs.show && {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Mobile coffee packages",
            itemListElement: pkgs.packages.map((p) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: p.name, description: richToText(p.short) },
            })),
          },
        }),
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}
