import Link from "next/link"
import { Logo } from "@/components/logo"
import { cms, cmsSection } from "@/cms/visual"
import { getPaths, getPublishedPages, getSection } from "@/cms/content"
import { getContact } from "@/cms/seo"
import { siteNav } from "@/content/site"
import { resolveHref } from "@/cms/paths"

export async function Footer() {
  const paths = await getPaths()
  const [footer, contact, packages, pages] = await Promise.all([
    getSection("settings.footer"),
    getContact(),
    getSection("home.packages"),
    getPublishedPages(),
  ])
  const nav = siteNav(packages.show).map((item) => ({ ...item, href: resolveHref(item.href, paths) }))
  // Pages made in the editor with "Link to it in the footer" on.
  const made = pages.filter((page) => page.footer).map((page) => ({ label: page.name, href: `/${page.slug}` }))
  return (
    <footer {...cmsSection("settings.footer")} className="bg-pine text-white">
      <div className="shell py-16 lg:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Logo tone="light" />
            <p className="mt-5 max-w-sm leading-relaxed text-white/70" {...cms("settings.footer", "blurb")}>
              {footer.blurb}
            </p>
          </div>
          <div>
            <p className="eyebrow text-seafoam!">Explore</p>
            <ul className="mt-4 space-y-3">
              {[...nav, ...made, { label: "Get a quote", href: paths.quote }].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-white/85 hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow text-seafoam!">Contact</p>
            <ul className="mt-4 space-y-3 text-white/85">
              {contact.phoneHref && (
                <li>
                  <a href={contact.phoneHref} className="hover:text-white">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className="hover:text-white">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.instagram && <li>Instagram {contact.instagram}</li>}
              <li>{contact.base}</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-white/55 sm:flex-row sm:justify-between">
          <p {...cms("settings.footer", "copyright")}>{footer.copyright}</p>
          <p>
            {contact.base} · Serving {contact.region}
          </p>
        </div>
      </div>
    </footer>
  )
}
