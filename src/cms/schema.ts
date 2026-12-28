// The structured data (schema.org) Google reads. The business is described in
// full on the home page (src/components/json-ld.tsx); every other page points
// at it by its @id. A page made in the editor gets its own from what the
// client typed: nobody writes JSON.
import { base } from "@/content/area"
import { site } from "@/content/site"
import { findPhoto } from "@/lib/assets"
import { absolute } from "@/lib/site-url"
import { richToText } from "@/cms/rich"
import { pageDescription, pageTitle, type HeaderText, type PageInfo } from "@/cms/pages"
import type { Rich } from "@/cms/types"

export type SchemaNode = Record<string, unknown>

export const businessId = () => absolute("/#business")

export const address = {
  "@type": "PostalAddress",
  addressLocality: base.name,
  addressRegion: "NJ",
  addressCountry: "US",
}

export const areaServed = [
  { "@type": "AdministrativeArea", name: "Monmouth County, NJ" },
  { "@type": "AdministrativeArea", name: "Ocean County, NJ" },
]

// The business, named: enough for a page that isn't the home page.
export const provider = (phone: string): SchemaNode => ({
  "@type": "LocalBusiness",
  "@id": businessId(),
  name: site.name,
  url: absolute("/"),
  ...(phone && { telephone: phone }),
  address,
})

type Question = { question: string; answer: Rich }

// A page made in the editor: the page, its place in the site, the service it's
// about, and its questions and answers when it shows any.
export function pageSchema(page: PageInfo, header: HeaderText, questions: Question[], phone: string): SchemaNode {
  const url = absolute(`/${page.slug}`)
  const description = pageDescription(page, header.intro)
  const photo = findPhoto(header.photo.src || page.shareImage.src)
  const image = photo ? absolute(photo) : undefined
  const answered = questions
    .map((q) => ({ question: q.question.trim(), answer: richToText(q.answer) }))
    .filter((q) => q.question && q.answer)
  const service = page.kind === "service"

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: pageTitle(page),
        ...(description && { description }),
        ...(image && { primaryImageOfPage: { "@type": "ImageObject", url: image } }),
        breadcrumb: { "@id": `${url}#breadcrumb` },
        about: { "@id": service ? `${url}#service` : businessId() },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absolute("/") },
          { "@type": "ListItem", position: 2, name: page.name, item: url },
        ],
      },
      ...(service
        ? [
            {
              "@type": "Service",
              "@id": `${url}#service`,
              name: page.service.trim() || page.name,
              ...(description && { description }),
              url,
              ...(image && { image }),
              provider: provider(phone),
              areaServed,
            },
          ]
        : []),
      ...(answered.length
        ? [
            {
              "@type": "FAQPage",
              "@id": `${url}#faq`,
              mainEntity: answered.map((q) => ({
                "@type": "Question",
                name: q.question,
                acceptedAnswer: { "@type": "Answer", text: q.answer },
              })),
            },
          ]
        : []),
    ],
  }
}

// Safe to put inside a <script>: a "<" in the text can't close it.
export const schemaJson = (data: SchemaNode, space?: number) => JSON.stringify(data, null, space).replace(/</g, "\\u003c")
