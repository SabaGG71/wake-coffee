// Every editable part of the site, page by page, in the order it appears.
// `defaults` is today's copy (from src/content): the site shows it until a
// section is edited, and "Reset to original" brings it back.
//
// To make something new editable: add a field here, read it in the component.
import type { Field, PageKey, TableValue } from "@/cms/types"
import {
  area,
  background,
  besidePhoto,
  boxColor,
  design,
  everySection,
  headingSize,
  image,
  img,
  list,
  look,
  maybeLink,
  noExtras,
  photoDesign,
  photoItems,
  photoLook,
  photoSide,
  r,
  reviewFields,
  reviewLook,
  rich,
  space,
  text,
  toggle,
  topDesign,
  topExtras,
  topLook,
} from "@/cms/fields"
import * as home from "@/content/home"
import * as menu from "@/content/menu"
import * as pkgs from "@/content/packages"
import { family } from "@/content/site"

const headingHelp = "The first part of the heading, in dark ink."
const accentHelp = "The end of the heading, shown in teal."

// ---- Section helper --------------------------------------------------------
function section<const K extends string, D extends Record<string, unknown>>(def: {
  key: K
  page: PageKey
  title: string
  description: string
  path: string
  fields: Field[]
  defaults: D
}) {
  return def
}

const cell = (value: boolean | number | string) =>
  value === true ? "yes" : value === false ? "" : typeof value === "number" ? `dots:${value}` : value

// The menu's dish lists share one shape.
const dishFields: Field[] = [
  text("name", "Name"),
  text("diet", "Diet tags", "Codes from the legend, separated by commas. For example: V, GFA"),
  area("line", "Ingredients", "Separate with a middle dot (·), as on the printed menu."),
]
const dishes = (items: menu.Dish[]) =>
  items.map((d) => ({ name: d.name, diet: (d.diet ?? []).join(", "), line: d.line }))

export const SECTIONS = [
  // ===== Home page ==========================================================
  section({
    key: "home.hero",
    page: "home",
    title: "Top of the page",
    description: "The big heading, the first paragraph, the buttons and the main photo.",
    path: "/",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading", headingHelp),
      text("titleAccent", "Heading, teal part", accentHelp),
      rich("intro", "Paragraph under the heading"),
      text("primaryCta", "Main button", "Opens the quote page."),
      text("secondaryCta", "Second button", "Scrolls down to the packages."),
      image("photo", "Main photo"),
      ...topExtras,
      ...topDesign,
    ],
    defaults: {
      eyebrow: "Coffee and food catering",
      title: "Coffee catering in",
      titleAccent: "Monmouth & Ocean County, NJ.",
      intro: r(
        "We bring the whole café to you. Specialty coffee for offices, weddings, and events, plus scratch-made food from Wake Coffee & Kitchen.",
      ),
      primaryCta: "Get my custom quote",
      secondaryCta: "See the packages",
      photo: img("barista-at-outdoor-coffee-cart", "A Wake barista making drinks at an outdoor coffee cart"),
      ...noExtras,
      ...topLook,
      stickerSmall: "From the",
      stickerBig: "WAKE TEAM",
      facts: home.facts,
    },
  }),
  section({
    key: "home.ticker",
    page: "home",
    title: "Running strip",
    description: "The dark strip of short lines that scrolls under the top of the page.",
    path: "/",
    fields: [list("items", "Lines", "line", [text("text", "Line")], { titleKey: "text" }), background("ink")],
    defaults: { items: home.ticker.map((t) => ({ text: t })), background: "ink" },
  }),
  section({
    key: "home.family",
    page: "home",
    title: "The Wake family",
    description: "“One team, one standard” and the three Wake places. The first name is also the button in the header.",
    path: "/#family",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      text("hereLabel", "Label on this site’s card"),
      list(
        "brands",
        "Places",
        "place",
        [text("name", "Name"), area("line", "One line about it"), toggle("current", "This is the Mobile Café (shows the label)")],
        { titleKey: "name", max: 4 },
      ),
      ...everySection(),
    ],
    defaults: {
      ...look(),
      eyebrow: "The Wake family",
      title: "One team, one standard, three ways to get it.",
      hereLabel: "You are here",
      brands: family.map((b) => ({ name: b.name, line: b.line, current: Boolean("current" in b && b.current) })),
    },
  }),
  section({
    key: "home.packages",
    page: "home",
    title: "Packages",
    description: "The five package cards, their photos and prices, and the comparison table.",
    path: "/#packages",
    fields: [
      toggle("show", "Show the packages section"),
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      text("helpLink", "Link next to the heading", "Opens the quote page."),
      text("swipeHint", "Hint on phones", "{count} becomes the number of packages."),
      text("startingAtLabel", "“Starting at” label"),
      toggle("showEmptyPrices", "Show “Starting at $___” when a price is empty", "Turn off before launch if a price is still missing."),
      text("detailsLabel", "“Full details” label"),
      text("glanceLabel", "“At a glance” label"),
      list(
        "packages",
        "Packages",
        "package",
        [
          text("name", "Name"),
          {
            type: "select",
            key: "pour",
            label: "Label on the card",
            options: [
              { value: "draft", label: "Draft" },
              { value: "espresso", label: "Espresso" },
              { value: "both", label: "Espresso + Draft" },
            ],
          },
          text("tagline", "Tagline"),
          rich("short", "Short description (on the card)"),
          text("startingAt", "Starting price", "Just the number, for example 450. Leave empty for now if you like."),
          rich("full", "Full description (behind “Full details”)"),
          list("glance", "At a glance", "row", [text("label", "Label"), area("value", "Text")], { titleKey: "label" }),
          text("cta", "Button"),
          list("photos", "Photos", "photo", [image("image", "Photo")], {
            help: "One photo, or two to show side by side.",
            max: 2,
          }),
        ],
        { titleKey: "name", max: 8 },
      ),
      text("compareTitle", "Comparison table heading"),
      text("compareHint", "Comparison table hint on phones"),
      { type: "table", key: "compare", label: "Comparison table" },
      ...everySection(),
    ],
    defaults: {
      ...look(),
      show: pkgs.packagesReady,
      eyebrow: "Packages",
      title: "Our mobile coffee packages.",
      helpLink: "→ Not sure which? We’ll help you pick",
      swipeHint: "Swipe for all {count} packages →",
      startingAtLabel: "Starting at",
      showEmptyPrices: pkgs.SHOW_EMPTY_PRICES,
      detailsLabel: "Full details",
      glanceLabel: "At a glance",
      packages: pkgs.packages.map((p) => ({
        name: p.name,
        pour: p.pour as string,
        tagline: p.tagline,
        short: r(p.short),
        startingAt: p.startingAt,
        full: r(p.full.join("\n\n")),
        glance: p.glance,
        cta: p.cta,
        photos: p.photos.map((ph) => ({ image: img(ph.name, ph.alt) })),
      })),
      compareTitle: "Compare the packages",
      compareHint: "Swipe the table to see every package.",
      compare: {
        columns: pkgs.compareColumns,
        rows: pkgs.compareRows.map((row) => ({ label: row.label, cells: row.cells.map(cell) })),
      } as TableValue,
    },
  }),
  section({
    key: "home.menu",
    page: "home",
    title: "Coffee, plus a real menu",
    description: "The mint section about food from Wake Coffee & Kitchen.",
    path: "/#menu",
    fields: [
      image("photo", "Photo"),
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      rich("body", "Text"),
      list("included", "Three short points", "point", [text("title", "Title"), text("line", "Line")], {
        titleKey: "title",
        max: 3,
      }),
      text("menuButton", "Button to the menu page"),
      text("askLink", "Link to the quote page"),
      background("mint"),
      ...besidePhoto,
      headingSize(),
      space(),
    ],
    defaults: {
      ...look("mint"),
      photoSide: "left",
      photoShape: "tall",
      photoFrame: "shadow",
      photo: img("wake-iced-latte", "An iced latte in a Wake cup printed with the wave mascot"),
      eyebrow: "Backed by Wake Coffee & Kitchen",
      title: "Coffee, plus a real menu.",
      body: r(
        "Most mobile coffee companies are coffee-only. We’re backed by our sister restaurant, so your event can have the same scratch-made breakfast and lunch next to our espresso program.\n\nNo juggling a separate caterer and a separate coffee vendor. One team handles both.",
      ),
      included: home.included,
      menuButton: "See the full menu",
      askLink: "→ Ask for the event menu",
    },
  }),
  section({
    key: "home.events",
    page: "home",
    title: "Events we cater",
    description: "The dark section with the event types and the companies you’ve worked with.",
    path: "/#events",
    fields: [
      text("script", "Handwritten line"),
      text("title", "Heading"),
      area("intro", "Paragraph"),
      text("pastLabel", "Small label above the names"),
      area("pastNames", "Who you’ve done events with"),
      area("pastLine", "Line under the names"),
      text("cta", "Link to the quote page"),
      list(
        "events",
        "Event types",
        "event type",
        [text("name", "Name"), area("line", "One line about it"), maybeLink("link", "Opens", "Makes the name a link, for example to the page about this kind of event.")],
        { titleKey: "name" },
      ),
      design(toggle("mascot", "Show the mascot in the corner")),
      ...everySection("ink"),
    ],
    defaults: {
      ...look("ink"),
      mascot: true,
      script: "Wherever you are",
      title: "Coffee catering for offices, weddings, and everything in between.",
      intro: "We bring the bar, the baristas, and the food if you want it. You tell us where.",
      pastLabel: "We’ve done events with",
      pastNames: `${home.pastEvents.with.slice(0, -1).join(", ")} and ${home.pastEvents.with.at(-1)}`,
      pastLine: `Including the ${home.pastEvents.beacon.join(" and the ")}. As seen at the ${home.pastEvents.seenAt}.`,
      cta: "→ Check your date",
      events: home.events.map((e) => ({ ...e, link: "" })),
    },
  }),
  section({
    key: "home.gallery",
    page: "home",
    title: "Photo gallery",
    description: "The grid of event photos.",
    path: "/",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      text("instagramLine", "Line before the Instagram handle"),
      photoItems,
      ...photoDesign,
    ],
    defaults: {
      ...photoLook,
      eyebrow: "On location",
      title: "From recent events.",
      instagramLine: "More on Instagram,",
      items: home.gallery.map((g) => ({ image: img(g.photo, g.alt), span: g.span, caption: "" })),
    },
  }),
  section({
    key: "home.how",
    page: "home",
    title: "How booking works",
    description: "The three numbered steps.",
    path: "/#how",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      list("steps", "Steps", "step", [text("title", "Title"), area("body", "Text")], { titleKey: "title", max: 4 }),
      text("callLine", "Line before the phone number"),
      ...everySection(),
    ],
    defaults: {
      ...look(),
      eyebrow: "How booking works",
      title: "Three steps. We take it from there.",
      steps: home.steps,
      callLine: "Rather talk it through first? Call",
    },
  }),
  section({
    key: "home.area",
    page: "home",
    title: "Where we serve",
    description: "The service area text next to the map. The towns on the map stay as they are.",
    path: "/#area",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      rich("body", "Text"),
      text("link", "Link under the towns"),
      background(),
      boxColor("white"),
      headingSize(),
      space(),
    ],
    defaults: {
      ...look(),
      boxColor: "white",
      eyebrow: "Where we serve",
      title: "Coffee catering across Monmouth & Ocean County.",
      body: r(
        "Wake Mobile Café is based in Wall Township, NJ, right next to Belmar. We bring the Tap Truck or a cart to weddings, offices, and events across both counties and all over New Jersey, and we’ll travel to Philadelphia and New York City.",
      ),
      link: "→ Not on the list? Check your date",
    },
  }),
  section({
    key: "home.reviews",
    page: "home",
    title: "Reviews",
    description: "What people say about the Wake team.",
    path: "/",
    fields: reviewFields,
    defaults: {
      ...reviewLook,
      eyebrow: "What people say about the Wake team",
      title: "",
      quotes: home.reviews.map((q) => ({ text: q, name: "", detail: "" })),
    },
  }),
  section({
    key: "home.quote",
    page: "home",
    title: "Quote form at the bottom",
    description: "The box with the quote form at the end of the home and menu pages.",
    path: "/#quote",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      area("body", "Text"),
      background(),
      boxColor("mint"),
      headingSize(),
      space(),
    ],
    defaults: {
      ...look(),
      boxColor: "mint",
      eyebrow: "Get a quote",
      title: "Bring the full Wake experience to your next event.",
      body: "Check your date and tell us about the event. We’ll come back with the right setup and a custom quote.",
    },
  }),

  // ===== Menu page ==========================================================
  section({
    key: "menu.intro",
    page: "menu",
    title: "Top of the page",
    description: "The heading, the line under it and the button.",
    path: "/menu",
    fields: [
      text("title", "Heading", headingHelp),
      text("titleAccent", "Heading, teal part", accentHelp),
      rich("body", "Line under the heading"),
      text("button", "Button"),
      ...everySection(),
    ],
    defaults: {
      ...look(),
      title: "Coffee and food",
      titleAccent: "catering menu.",
      body: r(
        "Drinks from our bar and food from our scratch kitchen at Wake Coffee & Kitchen. Pick your favorites and we’ll build your event menu with you.",
      ),
      button: "Get my custom quote",
    },
  }),
  section({
    key: "menu.signatures",
    page: "menu",
    title: "Signature drinks",
    description: "“Craft beverages”: the big signature card and the drinks next to it.",
    path: "/menu#signatures",
    fields: [
      text("navLabel", "Name in the section bar"),
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      image("photo", "Photo on the big card"),
      text("signatureLabel", "Label on the big card"),
      text("draftLabel", "“On draft” label"),
      list(
        "drinks",
        "Drinks",
        "drink",
        [
          text("name", "Name"),
          text("accent", "Teal part of the name", "Type the words exactly as they appear in the name."),
          area("line", "Description"),
          toggle("draft", "Show the “On draft” label"),
          text("flavors", "Flavors", "Separate with commas. Leave empty for none."),
        ],
        { titleKey: "name", help: "The first drink gets the big card." },
      ),
      ...everySection(),
    ],
    defaults: {
      ...look(),
      navLabel: "Signatures",
      eyebrow: "From the bar",
      title: "Craft beverages",
      photo: img("wake-iced-latte", "An iced latte in a clear cup with the Wake wave mascot sticker"),
      signatureLabel: "Our signature",
      draftLabel: "On draft",
      drinks: menu.signatures.map((d) => ({
        name: d.name,
        accent: d.accent ?? "",
        line: d.line ?? "",
        draft: Boolean(d.draft),
        flavors: (d.flavors ?? []).join(", "),
      })),
    },
  }),
  section({
    key: "menu.classics",
    page: "menu",
    title: "Classics",
    description: "The list of classic drinks.",
    path: "/menu#classics",
    fields: [
      text("title", "Heading", "Also the name in the section bar."),
      list("drinks", "Drinks", "drink", [text("name", "Name"), text("note", "Small note", "For example 4oz.")], {
        titleKey: "name",
      }),
      ...everySection(),
    ],
    defaults: { ...look(), title: "Classics", drinks: menu.classics.map((d) => ({ name: d.name, note: d.note ?? "" })) },
  }),
  section({
    key: "menu.tea",
    page: "menu",
    title: "Tea",
    description: "The tea board.",
    path: "/menu#tea",
    fields: [
      text("title", "Heading", "Also the name in the section bar."),
      list("drinks", "Teas", "tea", [text("name", "Name"), text("line", "Description")], { titleKey: "name" }),
    ],
    defaults: { title: "Tea", drinks: menu.tea.map((d) => ({ name: d.name, line: d.line ?? "" })) },
  }),
  section({
    key: "menu.riptides",
    page: "menu",
    title: "Riptides",
    description: "The house sparkling energy drinks and their flavors.",
    path: "/menu#riptides",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading", "Also the name in the section bar."),
      text("countLine", "Line under the heading", "{count} becomes the number of flavors."),
      list(
        "flavors",
        "Flavors",
        "flavor",
        [
          text("name", "Name"),
          text("line", "Fruit"),
          { type: "colors", key: "colors", label: "Colors of the round swatch", max: 3 },
        ],
        { titleKey: "name" },
      ),
      ...everySection("tile"),
    ],
    defaults: {
      ...look("tile"),
      eyebrow: menu.riptides.line,
      title: "Riptides",
      countLine: "{count} flavors to pick from.",
      flavors: menu.riptides.flavors,
    },
  }),
  section({
    key: "menu.seasonal",
    page: "menu",
    title: "Seasonal drinks",
    description: "The seasonal signatures with the photo beside them.",
    path: "/menu#seasonal",
    fields: [
      text("navLabel", "Name in the section bar"),
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      image("photo", "Photo"),
      list(
        "drinks",
        "Drinks",
        "drink",
        [text("name", "Name"), text("accent", "Teal part of the name"), area("line", "Description")],
        { titleKey: "name" },
      ),
      background(),
      photoSide(),
      headingSize(),
      space(),
    ],
    defaults: {
      ...look(),
      photoSide: "left",
      navLabel: "Seasonal",
      eyebrow: menu.seasonal.title,
      title: menu.seasonal.line,
      photo: img("branded-iced-coffee-cups", "Two guests clinking iced lattes in Wake cups"),
      drinks: menu.seasonal.items.map((d) => ({ name: d.name, accent: d.accent ?? "", line: d.line ?? "" })),
    },
  }),
  section({
    key: "menu.mission",
    page: "menu",
    title: "“Good Food Doesn’t Lie.”",
    description: "The gold band with the mascot.",
    path: "/menu",
    fields: [text("title", "Heading"), area("body", "Text"), toggle("mascot", "Show the mascot"), ...everySection("gold")],
    defaults: { title: menu.mission.title, body: menu.mission.line, mascot: true, ...look("gold") },
  }),
  section({
    key: "menu.kitchen",
    page: "menu",
    title: "Food: heading and diet tags",
    description: "The heading above the food, the diet tag legend, and the “Feeding a crowd?” box.",
    path: "/menu#salads",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading"),
      list("diets", "Diet tags", "tag", [text("code", "Code", "For example GFA."), text("meaning", "Meaning")], {
        titleKey: "code",
      }),
      text("crowdTitle", "Box heading"),
      area("crowdBody", "Box text"),
      text("crowdButton", "Box button"),
      ...everySection(),
    ],
    defaults: {
      ...look(),
      eyebrow: "From the kitchen",
      title: "Scratch-made food, next to the coffee.",
      diets: Object.entries(menu.diets).map(([code, meaning]) => ({ code, meaning })),
      crowdTitle: "Feeding a crowd?",
      crowdBody: "Tell us the event, the time of day, and the headcount. We’ll put the food and the coffee on one quote.",
      crowdButton: "Get my custom quote",
    },
  }),
  section({
    key: "menu.salads",
    page: "menu",
    title: "Salads",
    description: "The salad board and the add-ons line under it.",
    path: "/menu#salads",
    fields: [
      text("title", "Heading", "Also the name in the section bar."),
      list("dishes", "Salads", "salad", dishFields, { titleKey: "name" }),
      text("extras", "Add-ons line"),
    ],
    defaults: { title: "Salads", dishes: dishes(menu.salads), extras: menu.saladExtras.join(" · ") },
  }),
  section({
    key: "menu.soup",
    page: "menu",
    title: "Soup",
    description: "The soup board.",
    path: "/menu#soup",
    fields: [
      text("title", "Heading", "Also the name in the section bar."),
      list("dishes", "Soups", "soup", dishFields, { titleKey: "name" }),
    ],
    defaults: { title: "Soup", dishes: dishes(menu.soups) },
  }),
  section({
    key: "menu.sandwiches",
    page: "menu",
    title: "Sandwiches",
    description: "The sandwich board.",
    path: "/menu#sandwiches",
    fields: [
      text("title", "Heading", "Also the name in the section bar."),
      text("note", "Gold label next to the heading"),
      list("dishes", "Sandwiches", "sandwich", dishFields, { titleKey: "name" }),
    ],
    defaults: { title: "Sandwiches", note: menu.sandwichNote, dishes: dishes(menu.sandwiches) },
  }),

  // ===== Quote page =========================================================
  section({
    key: "quote.desk",
    page: "quote",
    title: "Top of the page",
    description: "The heading, what one quote covers, the call box and the strip on the form.",
    path: "/quote",
    fields: [
      text("eyebrow", "Small line above the heading"),
      text("title", "Heading", headingHelp),
      text("titleAccent", "Heading, teal part", accentHelp),
      area("body", "Paragraph"),
      text("coverLabel", "Label above the list"),
      list(
        "cover",
        "What one quote covers",
        "row",
        [
          text("tag", "Label"),
          {
            type: "select",
            key: "color",
            label: "Label color",
            options: [
              { value: "teal", label: "Teal" },
              { value: "gold", label: "Gold" },
              { value: "mint", label: "Mint" },
            ],
          },
          area("line", "Text"),
        ],
        { titleKey: "tag", max: 5 },
      ),
      list("strip", "Moving strip on the form", "line", [text("text", "Line")], { titleKey: "text", max: 5 }),
      text("callLabel", "Call box label"),
      text("basedLabel", "“Based in” label"),
      text("servingLabel", "“Serving” label"),
      text("instagramLabel", "“Instagram” label"),
      boxColor("mint"),
      headingSize(),
    ],
    defaults: {
      boxColor: "mint",
      headingSize: "normal",
      eyebrow: "Get a quote",
      title: "Get a custom coffee",
      titleAccent: "catering quote.",
      body: "Check your date and tell us about the event. We’ll come back with the right setup and a custom quote.",
      coverLabel: "One team, one quote",
      cover: [
        { tag: "Espresso", color: "teal", line: "Handcrafted drinks, made to order by trained Wake baristas." },
        { tag: "Draft", color: "gold", line: "Signature draft lattes and cold brew, poured in seconds." },
        { tag: "Food", color: "mint", line: "Scratch-made breakfast and lunch from Wake Coffee & Kitchen." },
      ],
      strip: ["Check your date", "Tell us about the event", "Get your custom quote"].map((t) => ({ text: t })),
      callLabel: "Rather talk it through?",
      basedLabel: "Based in",
      servingLabel: "Serving",
      instagramLabel: "Instagram",
    },
  }),
  section({
    key: "quote.moments",
    page: "quote",
    title: "Photos under the form",
    description: "The heading and the three photos below the quote form.",
    path: "/quote",
    fields: [
      text("title", "Heading"),
      list("items", "Photos", "photo", [image("image", "Photo"), text("caption", "Caption")], {
        titleKey: "caption",
        max: 3,
      }),
      ...everySection(),
    ],
    defaults: {
      ...look(),
      title: "The truck, the carts, and the team behind Wake Coffee & Kitchen.",
      items: [
        {
          image: img("wake-coffee-mobile-truck", "The grey Wake Mobile Café truck with its service window open at an indoor event"),
          caption: "The truck",
        },
        {
          image: img("wake-coffee-mobile-cafe-setup", "A Wake Coffee & Kitchen cart with an espresso machine set up outdoors"),
          caption: "A cart",
        },
        { image: img("branded-iced-coffee-cups-at-event", "Two iced lattes in Wake cups held up at an event"), caption: "Your guests" },
      ],
    },
  }),

  // ===== Site settings ======================================================
  section({
    key: "settings.contact",
    page: "settings",
    title: "Contact details",
    description: "The phone number, email and Instagram shown across the site.",
    path: "/",
    fields: [
      text("phone", "Phone number", "As it should look, for example (848) 200-2132. Tapping it on a phone calls it."),
      text("email", "Email", "Leave empty to hide it."),
      text("instagram", "Instagram handle", "With the @."),
      text("base", "Based in"),
      text("region", "Main service area"),
      text("reach", "Also travel to"),
    ],
    defaults: {
      phone: "(848) 200-2132",
      email: "",
      instagram: "@wakemobilecafe",
      base: "Wall Township, NJ",
      region: "Monmouth & Ocean County",
      reach: "NJ, PA & NYC",
    },
  }),
  section({
    key: "settings.footer",
    page: "settings",
    title: "Footer",
    description: "The text at the very bottom of every page.",
    path: "/",
    fields: [area("blurb", "Line under the logo"), text("copyright", "Copyright line")],
    defaults: {
      blurb: "Full-service specialty coffee for offices, weddings, and events, from the team behind Wake Coffee & Kitchen.",
      copyright: "© 2026 Wake Mobile Café · A Wake Coffee & Kitchen brand",
    },
  }),
  section({
    key: "settings.seo",
    page: "settings",
    title: "Google and sharing",
    description: "The title and description Google shows for each page, and what a shared link says.",
    path: "/",
    fields: [
      text("homeTitle", "Home page: title", "Around 60 characters. Shown as the blue link in Google."),
      area("homeDescription", "Home page: description", "Around 155 characters. Shown under the link."),
      text("menuTitle", "Menu page: title"),
      area("menuDescription", "Menu page: description"),
      text("quoteTitle", "Quote page: title"),
      area("quoteDescription", "Quote page: description"),
    ],
    defaults: {
      homeTitle: "Coffee Catering in Monmouth & Ocean County, NJ | Wake Mobile Café",
      homeDescription:
        "Mobile espresso bar and coffee truck catering for weddings, offices, and events across Monmouth & Ocean County, NJ. Scratch-made food from Wake Coffee & Kitchen too.",
      menuTitle: "Coffee & Food Catering Menu | Wake Mobile Café",
      menuDescription:
        "The Wake Mobile Café catering menu: draft lattes, signature lattes, tea, Riptides sparkling energy drinks, and scratch-made salads, soup, and sandwiches from Wake Coffee & Kitchen.",
      quoteTitle: "Get a Coffee Catering Quote | Wake Mobile Café",
      quoteDescription:
        "Check your date and get a custom quote for coffee and food catering in Monmouth & Ocean County, NJ: espresso, draft lattes, and scratch-made food from Wake Coffee & Kitchen.",
    },
  }),
  section({
    key: "settings.pages",
    page: "settings",
    title: "Page addresses",
    description:
      "The web address of the menu and quote pages. The home page is always the main address. Change one and every link on the site follows. The old address keeps working too, and tells Google the new one is the page’s address.",
    path: "/",
    fields: [
      { type: "slug", key: "menu", label: "Menu page", help: "Lowercase letters, numbers and dashes, like coffee-menu." },
      { type: "slug", key: "quote", label: "Quote page", help: "For example get-a-quote." },
    ],
    defaults: { menu: "menu", quote: "quote" },
  }),
]

type Sections = (typeof SECTIONS)[number]
export type SectionKey = Sections["key"]
export type SectionData<K extends SectionKey> = Extract<Sections, { key: K }>["defaults"]

export function findSection(key: string) {
  return SECTIONS.find((s) => s.key === key)
}
