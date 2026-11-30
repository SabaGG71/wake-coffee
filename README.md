# Wake Mobile Café

Catering site for Wake Mobile Café, the coffee truck and carts from Wake Coffee & Kitchen (Wall Township, NJ). Built by LocalEyes in the design language of Adam's Wake and Wavy's site drafts (10.13.26).

Stack: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS 4, shadcn/ui.

## Run it

```bash
npm install --registry=https://registry.npmjs.org
npm run dev
```

Open http://localhost:3000. The quote form is the client's FlashQuotes form (`src/components/home/flash-quotes.tsx`). FlashQuotes' embed script breaks on a `localhost` hostname (it points the iframe at the current origin), so on localhost the component renders the form's iframe directly; everywhere else the official script runs.

## Where things live

- `src/content/site.ts`: every phone number, link, social handle and the FlashQuotes form id. Nothing else should hard-code contact details.
- `src/content/home.ts`: the homepage's original copy, now the editor's defaults (see Site editor).
- `/quote` (`src/app/(site)/[page]/page.tsx`, `src/components/quote/quote-desk.tsx`): the FlashQuotes form as its own page, for links from Google, Instagram or the old wakeck.com/quote. The section id is `quote`, so every "Get a quote" button works there too. The footer links to it.
- `src/content/menu.ts`: the /menu page, from Wake Coffee & Kitchen's printed menu (no prices, as on the rest of the site). Sections live in `src/components/menu/*`.
- `src/content/packages.ts`: Adam's packages document (2026-11-17) word for word, plus its comparison table. `pour` sets the Espresso / Draft label on each card, `startingAt` fills the "Starting at $___" line Adam asked for.
- `src/components/home/*`: one file per homepage section.
- `src/app/globals.css`: brand colours (sampled from Adam's designs and the brand guide) and shared utilities (`shell`, `eyebrow`, `display`, `hard-shadow`).

## Site editor (/admin)

The client edits every text and photo on the site at `/admin` (one login). Two ways:

- **Edit on the page** (`/admin/visual`): the site in a frame (`/admin/preview`, the same pages plus the hidden sections, marked). Click text and type, click a photo to swap it, click a section's empty space for its full form in a side panel. Pointing at a section shows its toolbar: edit, move up or down, hide or show, add a section below. One Save for everything.
- **Forms** (`/admin/pages/home` and so on): each page's sections in order, with arrows to move them, Hide/Show, and "Add a section". Every part opens as a form with rich text (Tiptap: bold, italic, links, lists, colors), photo picker, lists that can be added to and reordered, and the package comparison table.

How it fits together:

- `src/cms/sections.ts`: every editable section, its fields and its defaults (today's copy from `src/content`). To make something new editable, add a field there and read it in the component with `getSection("key")`.
- `src/cms/content.ts`: one cached query for all content (`"use cache"`, tag `cms`). Saving calls `updateTag("cms")`, so the next visit shows the change. Only edited sections are stored; everything else falls back to the defaults, and the site still renders if the database is down or `DATABASE_URL` is missing.
- `src/cms/normalize.ts`: every save is cleaned on the server against the section's fields (links limited to http(s), mailto, tel and site paths).
- `src/db/schema.ts`: Drizzle tables `wake_content`, `wake_media`, `wake_media_files` (Neon Postgres). `npx drizzle-kit push` only ever touches `wake_*` tables.
- Uploaded photos are shrunk in the browser, turned upright and saved by sharp in the same six widths as the built-in photos, stored in the database and served from `/media/<id>.w640.webp` with a one-year cache (no Vercel image optimizer).
- `src/cms/visual.ts`: the `data-cms="section:path"` marks the page editor looks for. Components spread `cms(key, path)` on editable elements.
- Text colors: the Wake palette (`src/cms/palette.ts`) plus any other color from the color picker or a typed hex code. In rich text, select words and pick a color in the toolbar (Tiptap color mark). On the page, click a line and use the color bar above it; those colors are stored per section in `_colors` and rendered as one small `<style>` block in the site layout, keyed on the same `data-cms` marks.
- Photo lists (gallery, the quote page photos, a package's one or two photos) carry `data-cms-list`, so the page editor can add and remove photos in place.
- Sections on a page: `src/cms/layout.ts` holds each page's order (stored as the row `layout.<page>`, hidden ones flagged). The first section of a page and the quote form at the end of the menu stay in place. `src/components/page-bodies.tsx` renders a page's sections in that order for the site and for the preview; `src/components/layout-slot.tsx` wraps each one in a `display: contents` div the page editor moves.
- Added sections: `src/cms/blocks.ts` has six templates in the site's own look (text and photo, big statement, photo gallery, points, questions and answers, call to action), rendered by `src/components/blocks/block.tsx`. Each is stored as `block.<8 hex>` with its type and page, starts hidden, and can be deleted; built-in sections can only be hidden.
- Page addresses: Site settings → Page addresses renames the menu and quote pages (the home page stays `/`). `src/app/(site)/[page]/page.tsx` serves both at their current addresses; code links to plain `/menu` and `/quote` and runs them through `resolveHref` (`src/cms/paths.ts`), so every link follows. An old address still opens its page, with the new one as the canonical link. It isn't a 308 because Next 16 caches a redirect from this route without its Location header. The first visit to an address the site hasn't served yet is streamed, so an unknown address is a noindex soft 404 once, then a real 404.
- Login: `src/cms/auth.ts` (signed httpOnly cookie, 7 days), `src/proxy.ts` (signed-out visitors to `/admin/login`), and every page and Server Action checks the session again (`src/cms/session.ts`).

Environment (local `.env.local`, never committed; the same four in Vercel):

```
DATABASE_URL=postgresql://...      # Neon connection string
ADMIN_USERNAME=...
ADMIN_PASSWORD=...
AUTH_SECRET=...                    # 32+ random characters; changing it signs everyone out
```

## Photos

- `public/photos/`: web versions (upright, max 2400px, WebP q80). Reference them by file name without the extension, e.g. `<Photo name="wake-iced-latte" … />`. A missing file shows a labelled placeholder instead of breaking.
- `media/originals/`: the full-size files as the client sent them. Git-ignored. Many were sideways or upside down (orientation data was lost on export), so do not copy them straight into `public`.
- `public/brand/`: mascot, WAKE wordmark, and the Mobile Café badge cut to transparent in light teal, brand teal and white.
- After adding or changing a photo, run `node scripts/images/variants.mjs`. It saves each file in six widths (`name.w640.webp` and so on) and `src/lib/image-loader.ts` serves those, so the site never uses Vercel's image optimizer (the Hobby quota ran out on 2026-11-20 and returned 402s).

## Map

`src/components/home/service-map.tsx` uses Leaflet with OpenStreetMap tiles: no API key, attribution required. (CARTO's basemaps now stamp "API KEY REQUIRED" on every tile.) The tiles are muted to warm grey in `globals.css`. Towns and coordinates live in `src/content/area.ts`.

## SEO

- H1 and title: "Coffee catering in Monmouth & Ocean County, NJ".
- JSON-LD (`src/components/json-ld.tsx`): LocalBusiness with areaServed.
- FAQ removed at the client's request (Carrie, 2026-11-10). It lives in git history if it comes back.
- Package details stay in the HTML (native `<details>`), so search engines read them.
- Social image: `src/app/opengraph-image.jpg`.

## Still open

- Set `site.url` once the domain is known: canonical, OG image and JSON-LD switch to absolute URLs, and a sitemap/robots can be added.
- Adam to confirm the towns beyond the five on wakeck.com (`named: false` in `src/content/area.ts`).

- Production domain and DNS.
- Email for leads, if any besides FlashQuotes.
- Food photos for the "Coffee, plus a real menu" section.
- Whether the mobile café has its own Facebook page.
- Adam's sign-off on the draft lines in `src/content/home.ts` (event descriptions, step copy).
- "Starting at" prices: Adam fills them in later. Before launch, fill them or set `SHOW_EMPTY_PRICES` to false.
- Comparison table: the PDF lost its column lines; check the rows with blanks against Adam's original.
- Kent/Zane: package order (client's simplest-first vs. our biggest-first), whether "How booking works" stays (Carrie asked to remove it), and separate NYC, Philadelphia and New Jersey pages.
- Menu: the breakfast page (1/4 of the printed menu), the current seasonal list (printed one is "Summer"), what VA and VGA mean, and whether every item can be served at events. Lunch combos are left out for now.
