import { SAMPLES } from "./photos";
import { z } from "zod";
import { DEFAULT_LABELS as D, type Labels } from "./labels";
import { FAQ, fieldSchema, LINKS, type Field } from "./fields";

/** Text and menus edited under Admin, Pages and menus. Forms, validation and defaults all come from these lists. */
type Group = { title: string; about?: string; fields: Field[] };
const link = (label: string, href: string) => ({ label, href });
const T = (key: string, label: string, d: string, x: Partial<Field> = {}): Field => ({ key, label, kind: "text", default: d, ...x });
const links = (key: string, label: string, d: { label: string; href: string }[], help?: string): Field => ({ key, label, kind: "pairs", pair: LINKS, default: d, help, max: 14 });

export const CONTENT_GROUPS: Group[] = [
  { title: "Header menu", about: "The links at the top of every page and in the phone menu. Seven or fewer fit best.", fields: [links("menu", "Menu links", [link("Home", "/"), link("Shop", "/shop"), link("Skincare", "/category/skincare"), link("Makeup", "/category/makeup"), link("Collections", "/collections"), link("About", "/about"), link("Contact", "/contact")])] },
  {
    title: "Footer", fields: [
      { key: "footerNews", label: "Newsletter form in the footer", kind: "bool", default: false }, T("newsTitle", "Newsletter headline", "Notes on skin,\nonce or twice a month.", { kind: "textarea", max: 160 }),
      T("newsButton", "Newsletter button", "Join", { max: 40 }),
      T("footerShopTitle", "First column title", "Shop", { max: 40, help: "This column lists your categories by itself" }), T("footerHelpTitle", "Second column title", "Help", { max: 40 }),
      links("footerHelp", "Second column links", [link("Track an order", "/track"), link("Delivery", "/policies/shipping"), link("Returns", "/policies/returns"), link("Questions", "/faq"), link("Contact", "/contact")]),
      T("footerAboutTitle", "Third column title", "", { max: 40, help: "Empty uses the store name" }),
      links("footerAbout", "Third column links", [link("About", "/about"), link("Journal", "/journal"), link("Privacy", "/policies/privacy"), link("Terms", "/policies/terms")]),
      T("footerNote", "Copyright line", "", { help: "Empty shows the year, store name and address" }), T("watermark", "Large word at the bottom", "", { max: 24, help: "Empty uses the store name" }),
    ],
  },
  {
    title: "About page", about: "The headline and main text are under Website settings.", fields: [
      { key: "aboutImage", label: "Photograph", kind: "image", default: SAMPLES ? "/scenes/ritual.webp" : "" }, T("aboutHeading", "Text heading", "Why we started"), T("aboutButton", "Button text", "Browse the shop", { max: 40 }), T("brandsHeading", "Brand list heading", "The labels we carry"),
    ],
  },
  { title: "Homepage extras", about: "These sit around the sections of the homepage builder.", fields: [
    { key: "trust", label: "Delivery and payment strip", help: "Under the opening picture. The facts come from your delivery and payment settings", kind: "bool", default: false }, { key: "shelf", label: "Product shelf", help: "Nine featured products near the top, the first one large", kind: "bool", default: true }, T("shelfTitle", "Shelf title", "Loved right now", { max: 80 }),
    { key: "guide", label: "Shop guide and questions", help: "At the end of the homepage. It helps people and Google understand what you sell", kind: "bool", default: false }, T("guideTitle", "Guide title", "Korean skincare in Bangladesh", { max: 100 }),
    T("guideText", "Guide text", "Korean serums, toners, sunscreen, face wash and makeup, with prices in taka and delivery to all 64 districts. Order without an account, pay cash when it arrives, and follow your parcel with your phone number.\n\nকোরিয়ান স্কিন কেয়ার ও কসমেটিকস এখন ঘরে বসেই অর্ডার করুন। সারা বাংলাদেশে ডেলিভারি, পণ্য হাতে পেয়ে টাকা দিন।", { kind: "textarea", max: 1200 }),
  ] },
  { title: "Contact page", fields: [T("contactTitle", "Headline", "Talk to us", { max: 80 }), T("contactBody", "Text", "Unsure which serum suits you, or wondering where your parcel is? Write to us and a person will answer.", { kind: "textarea", max: 600 })] },
  { title: "Shop, collections and journal", fields: [T("shopTitle", "Shop headline", "The shop", { max: 80 }), T("shopIntro", "Shop introduction", "", { kind: "textarea", max: 400 }), T("collectionsTitle", "Collections headline", "Collections", { max: 80 }), T("journalTitle", "Journal headline", "Journal", { max: 80 })] },
  {
    title: "Questions page", about: "Shown at /faq. Google reads these answers too.", fields: [
      T("faqTitle", "Headline", "Good questions", { max: 80 }),
      { key: "faq", label: "Questions", kind: "pairs", pair: FAQ, max: 40, default: [
        { q: "Do you deliver outside Dhaka?", a: "Yes. We deliver to every district in Bangladesh by courier. The charge and delivery time for your district are shown at checkout before you order." },
        { q: "How can I pay?", a: "The payment methods available for your order are shown at checkout. Online payments are confirmed with the provider before we mark an order as paid." },
        { q: "Can I return a product?", a: "If something arrives damaged, incorrect or faulty, contact us with your order number and a photo. The full rules are on our returns page." },
        { q: "How do I follow my order?", a: "Open Track an order and enter your order number and phone number. Customers with an account can also see every order there." },
        { q: "Which product suits my skin?", a: "Each product page lists the skin types it was made for, and you can filter the shop by skin type. If you're unsure, write to us before ordering." },
      ] },
    ],
  },
];
export const LABEL_GROUPS: Group[] = [
  { title: "Buttons", fields: [T("addToBag", "Add to bag", D.addToBag), T("buyNow", "Buy now", D.buyNow), T("quickView", "Quick view", D.quickView), T("checkout", "Checkout", D.checkout), T("placeOrder", "Place order", D.placeOrder)].map((f) => ({ ...f, max: 40, required: true })) },
  { title: "Headings", fields: [T("bagTitle", "Shopping bag", D.bagTitle), T("reviews", "Reviews", D.reviews), T("related", "Related products", D.related), T("thanks", "Order placed", D.thanks)].map((f) => ({ ...f, max: 60, required: true })) },
  { title: "Delivery sentence", about: "Shown at checkout. {place} becomes the district and {eta} the time set for its delivery area.", fields: [T("deliveryTime", "Sentence", D.deliveryTime, { max: 160, required: true })] },
];
const flat = (g: Group[]) => g.flatMap((x) => x.fields);
const withDefaults = (fields: Field[]) => { const d = Object.fromEntries(fields.map((f) => [f.key, f.default])), s = fieldSchema(fields); return z.preprocess((v) => ({ ...d, ...(v as object) }), s); };
export type Link = { label: string; href: string };
export type Qa = { q: string; a: string };
export type Content = { menu: Link[]; newsTitle: string; newsButton: string; footerShopTitle: string; footerHelpTitle: string; footerHelp: Link[]; footerAboutTitle: string; footerAbout: Link[]; footerNote: string; watermark: string; aboutImage: string | null; aboutHeading: string; aboutButton: string; brandsHeading: string; contactTitle: string; contactBody: string; shopTitle: string; shopIntro: string; collectionsTitle: string; journalTitle: string; faqTitle: string; faq: Qa[]; trust: boolean; shelf: boolean; shelfTitle: string; guide: boolean; footerNews: boolean; guideTitle: string; guideText: string };
export const CONTENT = withDefaults(flat(CONTENT_GROUPS)) as unknown as z.ZodType<Content>;
export const LABELS = withDefaults(flat(LABEL_GROUPS)) as unknown as z.ZodType<Labels>;
