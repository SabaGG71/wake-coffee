// The ready sections in "Add a section". Each is a template (src/cms/blocks.ts)
// with a design, colors and words to start from: the site's own words, photos
// and reviews wherever it has some, example text elsewhere. Nothing here says
// anything about the business that the site doesn't say already.
import { events, gallery, included, steps } from "@/content/home"
import { packages } from "@/content/packages"
import { COPIED, SAMPLE, point, startingValues, templateOf, type BlockData, type OwnType } from "@/cms/blocks"
import { copyOf } from "@/cms/draft"
import { layoutOf, type LayoutPage } from "@/cms/layout"
import { sectionOf, type Rows } from "@/cms/rows"
import type { Row } from "@/cms/types"

export type Preset = { key: string; label: string; row: Row }
export type PresetGroup = { key: string; label: string; presets: Preset[] }

const photos = Object.fromEntries(gallery.map(({ photo, alt }) => [photo, { src: photo, alt }]))
const truck = photos["wake-mobile-cafe-food-truck"]
const cart = photos["wake-coffee-and-kitchen-mobile-cart-4"]
const cups = photos["branded-iced-coffee-cups-at-event"]
const latte = photos["wake-coffee-cup-with-latte-art"]
const tulip = { src: "latte-with-tulip-art-in-white-cup", alt: "Tulip art on a latte" }
const both = photos["wake-coffee-mobile-truck-setup"]
const sunrise = photos["wake-mobile-coffee-truck-setup-at-sunrise"]
const [tapCart, tapTruck] = ["Tap Cart", "Tap Truck"].map((wanted) => {
  const { name, tagline, photos } = packages.find((p) => p.name === wanted)!
  return { ...point(name, tagline), image: { src: photos[0].name, alt: photos[0].alt } }
})

const shot = (image: { src: string; alt: string }, span = "") => ({ image, span, caption: "" })
const points = included.map(({ title, line }) => point(title, line))

const questions = (region: string) => [
  { question: "Where do you serve?", answer: `${region}, and all over New Jersey. We travel to Philadelphia and New York City too.` },
  { question: "What do you bring?", answer: "The bar, the baristas, and the food if you want it. Our baristas arrive, set up, serve, and pack out." },
  { question: "How do we get a quote?", answer: "Tell us the date, the place, and roughly how many guests. We match the truck or a cart, and a menu, to your crowd and send back a clear quote." },
]

export function presetsFor(rows: Rows, page: LayoutPage): PresetGroup[] {
  const make = <T extends OwnType>(type: T, label: string, data: Partial<BlockData<T>> = {}): Preset => ({
    key: `${type}-${label}`,
    label,
    row: { type, ...startingValues(type, page), ...data },
  })
  const quotes = sectionOf(rows, "home.reviews").quotes
  const { region } = sectionOf(rows, "settings.contact")
  const faq = questions(region)
  const words = { eyebrow: "", title: SAMPLE.heading, body: SAMPLE.text }
  // The home page's reviews are in every design under "Reviews" already.
  const listed = new Set([...layoutOf(page).items, "home.reviews"])

  return [
    {
      key: "text",
      label: "Text and photos",
      presets: [
        make("textPhoto", "Text and photo", { photo: truck }),
        make("textPhoto", "Photo in the cart window", { photo: tapTruck.image, design: "window", background: "mint" }),
        make("textPhoto", "Photo on the right", { photo: latte, photoSide: "right", photoShape: "arch", background: "sand" }),
        make("textPhoto", "Text and photo in a box", { photo: cart, design: "card", boxColor: "mint" }),
        make("textPhoto", "Wide photo", { photo: both, design: "wide" }),
        make("textPhoto", "Text with short points", { photo: cups, photoShape: "square", points: included, button: "" }),
        make("textPhoto", "Words in the middle", { ...words, design: "words", align: "center", photo: { src: "", alt: "" }, background: "mint" }),
        make("statement", "Big statement"),
        make("statement", "The mascot says it", { title: "Come say hi at the window.", design: "bubble", background: "teal" }),
        make("statement", "Photo in the letters", { title: "Wake up.", design: "letters", photo: { ...tulip, focus: "50 28" }, photoZoom: "close", background: "paper" }),
        make("statement", "Big statement in the middle", { background: "teal", align: "center", mascot: false }),
      ],
    },
    {
      key: "reviews",
      label: "Reviews",
      presets: [
        make("reviews", "Big quotes", { quotes }),
        make("reviews", "Postcards", { title: "What people say.", quotes, design: "postcards", background: "teal" }),
        make("reviews", "Review cards", { title: "What people say.", quotes, design: "cards", columns: "2", background: "mint" }),
        make("reviews", "One big review", { quotes: quotes.slice(0, 1), design: "one", background: "gold" }),
        make("reviews", "Review with a photo", { quotes: quotes.slice(0, 1), design: "photo", photo: cups }),
        make("names", "Names of clients", { items: pastNames(rows).map((name) => ({ name, logo: { src: "", alt: "" } })), align: "center" }),
      ],
    },
    {
      key: "points",
      label: "Points and steps",
      presets: [
        make("cards", "Short points", { eyebrow: "Included", title: "What comes with it.", items: points }),
        make("cards", "Boxes", { eyebrow: "Included", title: "What comes with it.", items: points, design: "boxes", background: "mint" }),
        make("cards", "Numbered steps", { eyebrow: "How it works", title: "Three steps to your event.", items: steps.map(({ title, body }) => point(title, body)), design: "steps" }),
        make("cards", "Stamp card", { eyebrow: "How it works", title: "Three stamps to your event.", items: steps.map(({ title, body }) => point(title, body)), design: "stamps", background: "sand" }),
        make("cards", "Hanging sign", { eyebrow: "Events we cater", title: "Where we pour.", items: events.slice(0, 4).map(({ name, line }) => point(name, line)), design: "board", background: "mint" }),
        make("cards", "Rows beside the heading", { eyebrow: "Events we cater", title: "Where we pull up.", items: events.map(({ name, line }) => point(name, line)), design: "rows", background: "sand" }),
        make("cards", "Points with photos", {
          eyebrow: "What we bring",
          title: "The truck, the carts, the coffee.",
          items: [
            { ...point("The truck", "The kei truck draws the crowd, and draft service keeps the line moving."), image: truck },
            { ...point("A cart", "Our baristas arrive, set up, serve, and pack out."), image: cart },
            { ...point("The coffee", "Handcrafted drinks from trained baristas."), image: latte },
          ],
          design: "photos",
        }),
        make("cards", "Cups from above", {
          eyebrow: "On the menu",
          title: "What’s in the cup.",
          items: [
            { ...point("Signature lattes", "Double espresso with our house-made syrups and your choice of milk."), image: { ...tulip, focus: "50 35" } },
            { ...point("Shaken espresso", "Double espresso shaken over ice, finished with our signature Wake Whitecap."), image: { src: "wake-iced-latte", alt: "An iced latte with ice cubes on top", focus: "50 31" } },
            { ...point("The classics", "Cold brew, cortado, cappuccino, and more."), image: { ...latte, focus: "50 34" } },
          ],
          design: "cups",
          background: "gold",
        }),
        make("cards", "This or that", {
          eyebrow: "What we bring",
          title: "Truck or cart?",
          items: [tapTruck, tapCart],
          design: "pair",
        }),
        make("table", "Comparison table"),
      ],
    },
    {
      key: "photos",
      label: "Photo galleries",
      presets: [
        make("gallery", "Photos in different sizes", { items: gallery.map(({ photo, span }) => shot(photos[photo], span)) }),
        make("gallery", "Photos in a wave", { items: [truck, cups, cart, latte, sunrise].map((image) => shot(image)), design: "wave", background: "mint" }),
        make("gallery", "Photos all the same size", { items: gallery.slice(0, 6).map(({ photo }) => shot(photos[photo])), design: "even" }),
        make("gallery", "Tall photos", { items: [truck, cart, cups, latte].map((image) => shot(image)), design: "tall", columns: "4", background: "sand" }),
      ],
    },
    {
      key: "questions",
      label: "Questions",
      presets: [
        make("faq", "Questions and answers", { items: faq }),
        make("faq", "Questions like a chat", { items: faq, design: "chat", background: "sand" }),
        make("faq", "Questions in the middle", { items: faq, design: "center", background: "mint" }),
        make("faq", "All answers showing", { items: faq, design: "open" }),
      ],
    },
    {
      key: "cta",
      label: "Calls to action",
      presets: [
        make("cta", "Ask for a quote, in a box"),
        make("cta", "Ask for a quote, under an awning", { design: "awning", boxColor: "white", background: "mint" }),
        make("cta", "Ask for a quote, on a wave", { design: "wave", boxColor: "teal" }),
        make("cta", "Ask for a quote, across the page", { design: "band", background: "teal", phone: true }),
        make("cta", "Ask for a quote, with a photo", { design: "photo", photo: both, boxColor: "gold" }),
      ],
    },
    { key: "code", label: "Your own code", presets: [make("code", "HTML and CSS")] },
    {
      key: "site",
      label: "From your site",
      // As they are now. The ones already on this page can be duplicated there.
      presets: COPIED.filter((key) => !listed.has(key)).map((key) => ({ key, label: templateOf(key).label, row: copyOf(rows, key)! })),
    },
  ]
}

// "Clean Ocean Action, FPA Engineers and Beacon Events", as the names on it.
const pastNames = (rows: Rows) =>
  sectionOf(rows, "home.events")
    .pastNames.split(/,\s*(?:and\s+)?|\s+and\s+/)
    .map((name) => name.trim())
    .filter(Boolean)
