import { base, towns } from "@/content/area"
import { family, site } from "@/content/site"
import { headerKeyOf } from "@/cms/layout"
import { questionsOn, toPageInfo } from "@/cms/pages"
import { richToText } from "@/cms/rich"
import { headerOf, itemsOf, sectionOf, siteOf, type Rows } from "@/cms/rows"
import { address, areaServed, businessId, pageSchema, schemaJson, type SchemaNode } from "@/cms/schema"
import type { CustomPage } from "@/cms/types"
import { absolute } from "@/lib/site-url"

export function SchemaScript({ data }: { data: SchemaNode }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson(data) }} />
}

// The home page: LocalBusiness structured data.
export function JsonLd({ rows }: { rows: Rows }) {
  const { contact, home } = siteOf(rows)
  const pkgs = sectionOf(rows, "home.packages")
  const seo = sectionOf(rows, "settings.seo")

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
        ...(home.includes("home.packages") && {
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
export function PageJsonLd({ rows, page }: { rows: Rows; page: CustomPage }) {
  const questions = questionsOn(rows, itemsOf(rows, page))
  return <SchemaScript data={pageSchema(toPageInfo(page, rows[page]!), headerOf(rows, headerKeyOf(page)), questions, siteOf(rows).contact.phoneSchema)} />
}
