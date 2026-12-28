# Wake Mobile Café

Catering site for Wake Mobile Café, the coffee truck and carts from Wake Coffee & Kitchen (Wall Township, NJ). Built by LocalEyes in the design language of Adam's Wake and Wavy's site drafts (10.13.26).

Stack: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS 4, shadcn/ui.

## Run it

```bash
npm install --registry=https://registry.npmjs.org
npm run dev
```

Open http://localhost:3000. The quote form is the client's FlashQuotes form (`src/components/home/flash-quotes.tsx`). FlashQuotes' embed script breaks on a `localhost` hostname (it points the iframe at the current origin), so on localhost the component renders the form's iframe directly; everywhere else the official script runs.

## Check a change

```bash
npm run lint
npm run typecheck
npm test
```

`npm test` runs Playwright:

- `tests/unit`: the rules behind pages and addresses, in a second or two.
- `tests/e2e`: a real browser signs in to the editor, makes a page, publishes it, and opens it as a visitor and as Google would.

The browser tests build the site and run it on port 3210 with a database in memory (`tests/local-db.mjs`), so they never touch Neon or the live site. They use the Chrome on your computer. To run one of them: `npm test -- -g "footer link"`.

GitHub runs all three on every push (`.github/workflows/checks.yml`). When a test fails there, the run's page has a `playwright-report` to download, with a recording of what the browser did.

## Where things live

- `src/content/site.ts`: every phone number, link, social handle and the FlashQuotes form id. Nothing else should hard-code contact details.
- `src/content/home.ts`: the homepage's original copy, now the editor's defaults (see Site editor).
- `/quote` (`src/app/(site)/[page]/page.tsx`, `src/components/quote/quote-desk.tsx`): the FlashQuotes form as its own page, for links from Google, Instagram or the old wakeck.com/quote. The section id is `quote`, so every "Get a quote" button works there too. The footer links to it.
- `src/content/menu.ts`: the /menu page, from Wake Coffee & Kitchen's printed menu (no prices, as on the rest of the site). Sections live in `src/components/menu/*`.
- `src/content/packages.ts`: Adam's packages document (2026-11-17) word for word, plus its comparison table. `pour` sets the Espresso / Draft label on each card, `startingAt` fills the "Starting at $___" line Adam asked for.
- `src/components/home/*`: one file per homepage section.
- `src/app/globals.css`: brand colours (sampled from Adam's designs and the brand guide) and shared utilities (`shell`, `eyebrow`, `display`, `hard-shadow`).

## Site editor (/admin)

The client edits every text, photo and design on the site at `/admin` (one login), and can add sections and pages:

- **Edit on the page** (`/admin/visual`): the page in a frame (`/admin/preview`), with the hidden sections in it, marked. Click text and type, click a photo to swap it, click a section's empty space for its content and design in a side panel. Pointing at a section shows its toolbar: edit, move up or down, duplicate, hide or show, delete, add a section below. Every change shows at once, Undo and Redo step through them, and one Save puts them all on the site.
- **Add a section**: more than fifty ready sections as pictures of the real thing, plus the designs for the top of the page. "Custom code" makes one from HTML and CSS pasted into one box, up to 10,000 lines.
- **New pages** (`/admin/pages/new`): the client makes a page from a ready layout or copies any page, fills it in as a draft and publishes it. A page is copied or deleted from its card on the Overview too. See "Pages made in the editor" below.
- **Forms** (`/admin/pages/home` and so on): each page's sections in order, with arrows to move them, Hide/Show, Duplicate, and "Add a section". Every part opens as a form with rich text (Tiptap: bold, italic, links, lists, colors), a photo picker, lists that can be added to and reordered, and the package comparison table.

How it fits together:

- Everything is stored as rows (`src/db/schema.ts`, table `wake_content`: a key and its data). Only what was edited has a row. Everything else falls back to the defaults in code, and the site still renders if `DATABASE_URL` is missing.
- `src/cms/content.ts` reads the rows: the site through one cached query (`"use cache"`, tag `cms`), the editor without a cache. Every save ends with `refreshSite()` (`src/cms/refresh.ts`), so the next visit shows the change.
- `src/cms/rows.ts` turns rows into pages: what a section says, which sections a page has, where the pages are. `src/cms/draft.ts` is what the editor does to them (add, copy, move, hide, delete, undo). Both are pure functions, used on the server, in the browser and in the tests.
- `src/components/page-view.tsx` draws a page from the rows. Sections get everything as props (`k` their key, `s` what they say, `site` the rest) and load nothing themselves, so the site on the server and the editor in the browser draw exactly the same thing. That's also how the pictures of ready sections are made.
- `src/cms/sections.ts`: the site's own sections, their fields and defaults (today's copy from `src/content`). `src/cms/blocks.ts`: the sections that can be added, which are ten types of their own plus copies of the site's own ones. An added section is stored as `block.<8 hex>` with its type and page. It can be deleted. The site's own sections can only be hidden.
- `src/cms/presets.ts`: the ready sections in "Add a section". Each one is a type with a design, colors and words to start from.
- `src/cms/own-code.ts`: the section made from the client's own HTML and CSS. It's stored as typed and cleaned every time it's drawn, on the site and in the editor. `src/cms/sort-code.ts` tells the two apart, so CSS counts as CSS wherever it was pasted, in a `<style>` or not (`tests/unit/sort-code.spec.ts`). Only listed tags and attributes get through (`sanitize-html`), so JavaScript never runs. Every CSS selector gets the section's own in front (`postcss`), so its styles can't reach the rest of the page. `tests/unit/own-code.spec.ts` checks both.
- `src/cms/look.ts`: the fields under "Design" (background, heading size, room around, alignment, photo shape and so on). A field can depend on the chosen design (`when`).
- `src/cms/surface.ts`: a background sets the color of the text, links and buttons on it, so they can be read on any color. `tests/unit/surface.spec.ts` checks that.
- `src/cms/save.ts` and `src/cms/normalize.ts`: every save is checked and cleaned on the server against the section's fields (links limited to http(s), mailto, tel and site paths). A save names the fields that were changed and only those are stored, so two people can edit at the same time. When both change the same field, the last one counts (`tests/unit/save.spec.ts`).
- Next keeps the last screens as they were left and shows them again. The editor's start over on every visit instead (`src/components/admin/fresh.tsx`), so none comes back with old text. New screens go in `<Screen>`, which does that.
- `src/cms/visual.ts`: the `data-cms="section:path"` marks the page editor looks for. Components spread `cms(key, path)` on editable elements. `src/components/admin/page-frame.ts` puts typing, photo buttons and the toolbar on the page in the frame.
- Colors of single lines: the Wake palette (`src/cms/palette.ts`), the color picker or a typed hex code. On the page, click a line and use the color bar above it. They are stored per section in `_colors` and rendered as one small `<style>` block, keyed on the same `data-cms` marks. In rich text, select words and pick a color in the toolbar.
- Photos: uploads are shrunk in the browser, turned upright and saved by sharp in the same six widths as the built-in photos, stored in the database and served from `/media/<id>.w640.webp` with a one-year cache (no Vercel image optimizer).
- Order: `src/cms/layout.ts`, stored as the row `layout.<page>`, hidden sections flagged. The first section of a page and the quote form at the end of the menu stay in place.
- Page addresses: Site settings → Page addresses renames the menu and quote pages (the home page stays `/`). `src/app/(site)/[page]/page.tsx` serves both at their current addresses; code links to plain `/menu` and `/quote` and runs them through `resolveHref` (`src/cms/paths.ts`), so every link follows. Pages made in the editor have their own address, set on their "Address and Google" screen. Addresses that are taken or that the site needs itself are refused (`pageSlugProblem` in the same file). An old address still opens its page, with the new one as the canonical link. It isn't a 308 because Next 16 caches a redirect from this route without its Location header. The first visit to an address the site hasn't served yet is streamed, so an unknown address is a noindex soft 404 once, then a real 404.
- Login: `src/cms/auth.ts` (signed httpOnly cookie, 7 days), `src/proxy.ts` (signed-out visitors to `/admin/login`), and every screen (`src/components/admin/screen.tsx`) and Server Action checks the session again (`src/cms/session.ts`).
- The editor shows a drawing of the quote form instead of the real one (`src/components/quote-form.tsx`), because FlashQuotes counts every time the form opens.
- `npx drizzle-kit push` only ever touches `wake_*` tables.

To add a field to a section: add it to the section in `sections.ts` or `blocks.ts` with a default, and use `s.<field>` in its component. To add a type of section: describe it in `blocks.ts`, draw it in `src/components/blocks`, list it in `page-view.tsx`, and give it a ready version in `presets.ts`.

### Pages made in the editor

- A page starts from a ready layout (a service, an event type or blank) or as a copy of any other page, the home, menu and quote pages too (`src/cms/starters.ts`). A copy is separate: changing one leaves the other as it is.
- It is stored in `wake_content` like everything else, so a new page needs no database change: `page.<8 hex>` has its name, address, draft or published, and what Google sees (`src/cms/pages.ts`). `header.<same hex>` is the top of the page with the main heading. Its sections are ordinary `block.*` rows, and `layout.page.<hex>` keeps their order. The homepage's quote form always closes the page.
- Server Actions: `src/app/admin/page-actions.ts`. Drafts are only visible in the editor (`/admin/preview/page.<hex>`). Edits to a published page go live on Save.
- Buttons and links store the page's key, not its address, so they follow a rename. A button to a page that was deleted or unpublished goes to the quote page.
- Deleting a page (`deletePage`) removes its rows for good, after a window asks. Photos uploaded for it stay in the library.
- To add a ready layout, add an entry to `STARTERS`. Text inside `SAMPLE` (`src/cms/blocks.ts`) is example text: the editor marks it until it's replaced, and reminds the client before publishing.

Environment (local `.env.local`, never committed; the same four in Vercel):

```
DATABASE_URL=postgresql://...      # Neon connection string
ADMIN_USERNAME=...
ADMIN_PASSWORD=...
AUTH_SECRET=...                    # 32+ random characters; changing it signs everyone out
```

## Photos

- `public/photos/`: web versions (upright, max 2400px, WebP q80). Reference them by file name without the extension, e.g. `<Photo name="wake-iced-latte" … />`. An empty place for a photo has its label in the editor and nothing on the site.
- `media/originals/`: the full-size files as the client sent them. Git-ignored. Many were sideways or upside down (orientation data was lost on export), so do not copy them straight into `public`.
- `public/brand/`: mascot, WAKE wordmark, and the Mobile Café badge cut to transparent in light teal, brand teal and white.
- After adding or changing a photo, run `node scripts/images/variants.mjs`. It saves each file in six widths (`name.w640.webp` and so on) and `src/lib/image-loader.ts` serves those, so the site never uses Vercel's image optimizer (the Hobby quota ran out on 2026-11-20 and returned 402s).

## Map

`src/components/home/service-map.tsx` uses Leaflet with OpenStreetMap tiles: no API key, attribution required. (CARTO's basemaps now stamp "API KEY REQUIRED" on every tile.) The tiles are muted to warm grey in `globals.css`. Towns and coordinates live in `src/content/area.ts`.

## SEO

- H1 and title: "Coffee catering in Monmouth & Ocean County, NJ".
- Titles, descriptions and share photos are set in the editor: Site settings for the home, menu and quote pages, "Address and Google" for pages made there (`src/cms/seo.ts`).
- Structured data (`src/cms/schema.ts`, `src/components/json-ld.tsx`): the home page describes the business (LocalBusiness with areaServed). A page made in the editor gets WebPage, BreadcrumbList, a Service tied to the business, and FAQPage when it shows questions and answers. It is written from the page's own text, so the client never sees JSON.
- `src/app/sitemap.ts` and `src/app/robots.ts`: every published page is in the sitemap, except those set to stay out of Google. `/admin` is closed to crawlers. Keep Next at 16.5 or newer: with 16.4, Vercel went on serving the old sitemap after a page was published.
- Whole addresses (canonical links, sitemap, structured data) start with `siteUrl()` (`src/lib/site-url.ts`): `site.url` when it's set, otherwise the production domain Vercel gives the project. After connecting a domain, redeploy once.
- FAQ removed from the home page at the client's request (Carrie, 2026-11-10). It lives in git history if it comes back. A "Questions and answers" section can be added to any page in the editor.
- Package details stay in the HTML (native `<details>`), so search engines read them.
- Shared links show `src/app/opengraph-image.jpg`. A page made in the editor shows its own photo, cut to 1200 x 630 by `/media/<photo>.share.jpg`.

## Still open

- Adam to confirm the towns beyond the five on wakeck.com (`named: false` in `src/content/area.ts`).
- Production domain and DNS. Then redeploy, so every address on the site uses it.
- Email for leads, if any besides FlashQuotes.
- Food photos for the "Coffee, plus a real menu" section.
- Whether the mobile café has its own Facebook page.
- Adam's sign-off on the draft lines in `src/content/home.ts` (event descriptions, step copy).
- "Starting at" prices: Adam fills them in later. Before launch, fill them or set `SHOW_EMPTY_PRICES` to false.
- Comparison table: the PDF lost its column lines; check the rows with blanks against Adam's original.
- Kent/Zane: package order (client's simplest-first vs. our biggest-first), whether "How booking works" stays (Carrie asked to remove it), and separate NYC, Philadelphia and New Jersey pages.
- Menu: the breakfast page (1/4 of the printed menu), the current seasonal list (printed one is "Summer"), what VA and VGA mean, and whether every item can be served at events. Lunch combos are left out for now.
