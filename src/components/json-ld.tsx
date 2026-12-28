import { base, towns } from "@/content/area"
import { family, site } from "@/content/site"
import { getCustomPage, getHeader, getQuestions, getSection } from "@/cms/content"
import { headerKeyOf } from "@/cms/layout"
import { richToText } from "@/cms/rich"
import { address, areaServed, businessId, pageSchema, schemaJson, type SchemaNode } from "@/cms/schema"
import { getContact } from "@/cms/seo"
import type { CustomPage } from "@/cms/types"
import { absolute } from "@/lib/site-url"

export function SchemaScript({ data }: { data: SchemaNode }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson(data) }} />
}

// The home page: LocalBusiness structured data.
export async function JsonLd() {
  const [contact, pkgs, seo] = await Promise.all([getContact(), getSection("home.packages"), getSection("settings.seo")])

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": businessId(),
        name: site.name,
        description: seo.homeDescription,
        url: absolute("/"),
        image: absolute("/photos/wake-coffee-mobile-truck.webp"),
        ...(contact.phoneSchema && { telephone: contact.phoneSchema }),
        ...(contact.email && { email: contact.email }),
        address,
        geo: { "@type": "GeoCoordinates", latitude: base.lat, longitude: base.lng },
        areaServed: [...areaServed, ...towns.filter((t) => t.named).map((t) => ({ "@type": "City", name: `${t.name}, NJ` }))],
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

  return <SchemaScript data={data} />
}

// A page made in the editor.
export async function PageJsonLd({ page: key }: { page: CustomPage }) {
  const [page, header, questions, contact] = await Promise.all([getCustomPage(key), getHeader(headerKeyOf(key)), getQuestions(key), getContact()])
  return page && <SchemaScript data={pageSchema(page, header, questions, contact.phoneSchema)} />
}
