import type { Field } from "./fields";

const eyebrowless = (title: string): Field[] => [
  { key: "title", label: "Title", kind: "textarea", required: true, max: 160, default: title },
  { key: "body", label: "Text", kind: "textarea", max: 600 },
];
const cta: Field[] = [
  { key: "ctaLabel", label: "Button text", kind: "text", max: 40 },
  { key: "ctaHref", label: "Button link", kind: "text" },
];

/** Every homepage section type. The builder's forms, its validation and the storefront all read from here. */
/** Says only what the film shows and what is printed on the jar. */
export const FILM_STEPS = [{ title: "It opens like a peony.", text: "A flower lets go of its petals, and a jar rises out of the middle." }, { title: "Lift the lid.", text: "TXA and niacinamide, five percent together, in a cream full of small pink capsules." }, { title: "Small capsules, soft cream.", text: "Take one scoop, press it between your fingers and smooth it in." }];
export const SECTION_TYPES: Record<string, { label: string; about: string; fields: Field[] }> = {
  HERO: {
    label: "Hero", about: "Full-screen opening: a flower film that plays while one scrolls, or the 3D bottle",
    fields: [
      { key: "film", label: "Flower film", help: "On: the film with the opening flower. Off: the 3D bottle with the settings marked 3D below", kind: "bool", default: true },
      { key: "title", label: "Headline", help: "Put each line on its own row", kind: "textarea", required: true, max: 120 },
      { key: "body", label: "Subheadline", kind: "textarea", max: 300 },
      { key: "ctaLabel", label: "Main button text", kind: "text", max: 40 }, { key: "ctaHref", label: "Main button link", kind: "text" },
      { key: "cta2Label", label: "Second button text", kind: "text", max: 40 }, { key: "cta2Href", label: "Second button link", kind: "text" },
      { key: "steps", label: "Texts during the film", help: "Up to three, in the order of the film: the jar rises, it opens, the view from above", kind: "pairs", max: 3, pair: { a: "title", b: "text", aLabel: "Title", bLabel: "Text", long: true, one: "text" }, default: FILM_STEPS },
      { key: "filmProduct", label: "Product of the film", help: "The film ends with a button to it. Without one the main button is shown again", kind: "products" },
      { key: "products", label: "3D: product", help: "The first product chosen is shown in 3D", kind: "products" },
      { key: "model", label: "3D: Studio model", help: "Overrides the product above. Build models under 3D studio", kind: "relation", relation: "models" },
      { key: "petals", label: "3D: falling petals and sparkles", kind: "bool", default: true }, { key: "petalColor", label: "3D: petal colour", kind: "color", default: "#f0bdb3" },
      { key: "image", label: "3D: hero image", help: "Shown instead of 3D on devices that can't run it. Studio models bring their own", kind: "image" },
      { key: "video", label: "3D: background video", help: "Optional. Plays muted behind the headline", kind: "video" },
      { key: "chapters", label: "3D: lines revealed while scrolling", kind: "tags" },
    ],
  },
  STORY: { label: "Product story", about: "Large words beside one beautiful photograph", fields: [...eyebrowless("SKINCARE,\nREIMAGINED"), { key: "image", label: "Image", kind: "image" }, ...cta] },
  SLIDES: { label: "Picture slider", about: "Large sliding pictures with a 3D carousel effect. Add slides under Banners, placement Slider", fields: [{ key: "effect", label: "Effect", kind: "select", required: true, default: "coverflow", options: [{ value: "coverflow", label: "3D carousel" }, { value: "slide", label: "Slide" }, { value: "fade", label: "Fade" }] }, { key: "seconds", label: "Seconds per slide", kind: "number", default: 6, min: 3 }] },
  VIDEO: { label: "Video", about: "A film on the homepage, full width or as a card", fields: [
    { key: "video", label: "Video", help: "MP4 or WebM. Short and under 20 MB loads best on phones", kind: "video" }, { key: "image", label: "Cover picture", help: "Shown until the video plays", kind: "image" },
    { key: "title", label: "Title", kind: "textarea", max: 160 }, { key: "body", label: "Text", kind: "textarea", max: 400 }, { key: "size", label: "Size", kind: "select", required: true, default: "full", options: [{ value: "full", label: "Full width" }, { value: "card", label: "Card with rounded corners" }] },
    { key: "sound", label: "Play with sound", help: "Then it waits for a tap. Off plays silently by itself", kind: "bool" }, ...cta,
  ] },
  INGREDIENTS: { label: "Ingredients", about: "Interactive list of the ingredients saved under Products", fields: eyebrowless("PURE INGREDIENTS.\nPOWERFUL RESULTS.") },
  GLOW: {
    label: "Before / after", about: "Draggable comparison of two images",
    fields: [
      ...eyebrowless("YOUR SKIN.\nYOUR GLOW."), { key: "before", label: "Before image", kind: "image" }, { key: "after", label: "After image", kind: "image" },
      { key: "beforeLabel", label: "Before label", kind: "text", max: 40 }, { key: "afterLabel", label: "After label", kind: "text", max: 40 },
      { key: "note", label: "Disclosure", help: "Say what the images are. Real results need the person's consent", kind: "text", max: 200 },
    ],
  },
  GALLERY: { label: "Horizontal gallery", about: "Products that travel sideways as you scroll", fields: [...eyebrowless("THE K-BEAUTY\nCOLLECTION"), { key: "products", label: "Products", help: "Empty shows featured products", kind: "products" }, ...cta] },
  DETAIL: {
    label: "Cinematic detail", about: "Parallax photography with large animated text",
    fields: [...eyebrowless("BEAUTY IN\nEVERY DETAIL"), { key: "image", label: "Large image", kind: "image" }, { key: "image2", label: "Second image", kind: "image" }, { key: "image3", label: "Third image", kind: "image" }],
  },
  VIEWER: { label: "3D viewer", about: "Bottles shoppers can spin, zoom and explore", fields: [...eyebrowless("Turn it in the light."), { key: "products", label: "Products", help: "Up to five. Empty shows featured products", kind: "products" }, { key: "models", label: "3D Studio models", help: "Shown first, before the products", kind: "products", relation: "models" }] },
  CAROUSEL: { label: "Product carousel", about: "Full-width auto-playing slider", fields: [{ key: "title", label: "Title", kind: "text", max: 120 }, { key: "products", label: "Products", help: "Empty shows featured products", kind: "products" }] },
  COLLECTIONS: { label: "Featured collections", about: "Categories and collections marked as featured", fields: eyebrowless("Find your ritual") },
  BANNERS: { label: "Promotional banners", about: "Active banners from the Banners page", fields: [] },
  JOURNAL: { label: "Journal", about: "The three latest posts", fields: [{ key: "title", label: "Title", kind: "text", max: 120 }] },
  EDITORIAL: {
    label: "Image and text", about: "A flexible section for campaigns and stories",
    fields: [...eyebrowless(""), { key: "image", label: "Image", kind: "image" }, { key: "side", label: "Image side", kind: "select", options: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }] }, ...cta],
  },
  NEWSLETTER: { label: "Newsletter", about: "E-mail sign-up", fields: eyebrowless("Letters from Seoul") },
};
