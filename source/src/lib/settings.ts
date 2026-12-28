import { googleId, pixelId } from "./tags";
import { z } from "zod";
import { boot } from "./boot";
import { db } from "./db";
import { IS_ADMIN } from "../web/url";
import { safeUrl } from "./fields";
import { CONTENT, LABELS } from "./content";
import type { Permission } from "./permissions";
import { DEFAULT_THEME, HEX } from "./theme";

const s = (d = "", max = 400) => z.string().max(max).default(d);
const hex = (d: string) => z.string().regex(HEX, "Use a colour like #c08a6a").default(d);
const media = z.preprocess((v) => (v === "" || v === undefined ? null : v), safeUrl.nullable());
export const SETTINGS = {
  brand: z.object({
    logo: media, logoLight: media, icon: media, logoHeight: z.coerce.number().int().min(16).max(72).default(30),
    headerOn: z.boolean().default(true), footerOn: z.boolean().default(true), footerLogo: media, bottomOn: z.boolean().default(true), bottomImage: media,
    primary: hex(DEFAULT_THEME.primary), secondary: hex(DEFAULT_THEME.secondary), accent: hex(DEFAULT_THEME.accent), gold: hex(DEFAULT_THEME.gold), ink: hex(DEFAULT_THEME.ink), muted: hex(DEFAULT_THEME.muted),
    labelLine1: s("코리안 톤", 40), labelLine2: s("SEOUL, KOREA", 40),
  }),
  content: CONTENT, labels: LABELS,
  site: z.object({
    name: s("Korean Tone", 80), tagline: s("Luxury Korean skincare and cosmetics"),
    announcement: s("Complimentary delivery inside Dhaka on orders over ৳3,000"),
    email: s("hello@koreantone.com"), phone: s(""), address: s("Dhaka, Bangladesh"),
    instagram: s(), facebook: s(), youtube: s(), whatsapp: s(),
    aboutTitle: s("Quiet rituals, made in Seoul."),
    aboutBody: s("", 8000),
    maintenance: z.boolean().default(false),
    maintenanceMessage: s("We're refreshing the boutique. Please come back shortly."),
    orderEmail: s(""), lowStockEmail: z.boolean().default(true),
  }),
  seo: z.object({
    title: s("Korean Skincare & Cosmetics in Bangladesh – Korean Tone"),
    titleTemplate: s("%s – Korean Tone"),
    description: s("Shop Korean skincare and makeup in Bangladesh: serums, toners, sunscreen and more. Cash on delivery, bKash and Nagad, delivered to every district."),
    ogImage: s("/scenes/bloom/wide.webp"), googleVerification: s(), bingVerification: s(), facebookVerification: s(), lang: z.enum(["en", "bn"]).default("en"),
    productTitle: s("{name} by {brand}: Price in Bangladesh", 160), productDescription: s("Buy {name} by {brand} in Bangladesh for {price}. {text}", 300),
    categoryTitle: s("Korean {name} in Bangladesh", 160), returnDays: z.coerce.number().int().min(0).max(365).default(3), returnFees: z.enum(["free", "customer"]).default("free"), index: z.boolean().default(true),
  }),
  checkout: z.object({
    guest: z.boolean().default(true), emailRequired: z.boolean().default(false), phoneTracking: z.boolean().default(true),
    location: z.boolean().default(true), locationTitle: s("Do you want delivery to the place you are in right now?", 160), locationText: s("Tap the button and we fill in your address. You can still change it.", 300),
    device: z.boolean().default(true),
    couriers: z.array(z.object({ label: z.string().trim().min(1, "Name is required").max(60), href: safeUrl })).max(20).default([
      { label: "Steadfast", href: "https://steadfast.com.bd/t/{number}" }, { label: "Pathao", href: "https://merchant.pathao.com/tracking?consignment_id={number}&phone={phone}" }, { label: "RedX", href: "https://redx.com.bd/track-parcel/?trackingId={number}" },
    ]),
    invoiceNote: s("Thank you for choosing us. We hope your skin loves it.", 300), invoiceTerms: s("Please check the parcel in front of the courier. Report a wrong or damaged item within 3 days, unopened and with this invoice.", 600),
  }),
  display: z.object({
    en: z.boolean().default(true), bn: z.boolean().default(true), ko: z.boolean().default(true), lang: z.enum(["en", "bn", "ko"]).default("en"), autoLang: z.boolean().default(true),
    theme: z.enum(["light", "dark", "system"]).default("light"), themeToggle: z.boolean().default(true), view360: z.boolean().default(true),
    loader: z.enum(["off", "logo", "photo"]).default("logo"), loaderImage: media, hiddenPhotos: z.array(z.string().max(100)).max(50).default([]),
  }),
  i18n: z.object({ words: z.array(z.object({ en: z.string().trim().min(1).max(3000), bn: z.string().trim().max(3000).default(""), ko: z.string().trim().max(3000).default("") })).max(3000).default([]) }),
  popup: z.object({ style: z.enum(["design", "picture"]).default("design"),
    on: z.boolean().default(false), image: media, title: s("10% off your first order", 120), text: s("Use this code at checkout.", 400), code: s("WELCOME10", 40), button: s("Shop now", 40), href: z.preprocess((v) => (v === "" || v == null ? "/shop" : v), safeUrl),
    where: z.enum(["home", "all"]).default("home"), often: z.enum(["always", "day", "once"]).default("day"), delay: z.coerce.number().int().min(0).max(120).default(3),
    startsAt: z.preprocess((v) => v || null, z.coerce.date().nullable()), endsAt: z.preprocess((v) => v || null, z.coerce.date().nullable()),
  }),
  alerts: z.object({ onConfirmed: z.boolean().default(true), textConfirmed: s("Your order is confirmed", 160), onProcessing: z.boolean().default(true), textProcessing: s("We’re preparing your parcel", 160), onShipped: z.boolean().default(true), textShipped: s("Your parcel is with the courier", 160), onDelivered: z.boolean().default(true), textDelivered: s("Your parcel has been delivered", 160), onCancelled: z.boolean().default(true), textCancelled: s("Your order was cancelled", 160), onRefunded: z.boolean().default(true), textRefunded: s("Your money was sent back", 160), ring: z.boolean().default(true), ringSeconds: z.coerce.number().int().min(2).max(120).default(20), push: z.boolean().default(true), ask: z.boolean().default(true), askDelay: z.coerce.number().int().min(0).max(120).default(3), askText: s("Get offers and order news on this device.", 160) }),
  payments: z.object({
    COD: z.boolean().default(true), BKASH: z.boolean().default(true), NAGAD: z.boolean().default(true), SSLCOMMERZ: z.boolean().default(true),
    codLimit: z.number().int().min(0).default(20000), holdMinutes: z.number().int().min(10).max(1440).default(30),
    codNote: s("Pay the courier in cash when your parcel arrives."),
  }),
  /** Empty until the database knows how to take a review without an account. */
  reviews: z.object({ guest: z.boolean().nullable().default(null) }),
  tracking: z.object({
    /** Whole codes may be pasted: only the ID is kept. The first value comes from the file written when the site is published. */
    googleTag: z.string().trim().transform((s) => googleId(s) ?? s).pipe(z.string().regex(/^((GTM|GT|G)-[A-Z0-9]{4,14}|AW-\d{6,14})?$/, "No Google ID found in this text")).default(() => (typeof window === "undefined" ? "" : (window as unknown as { KT_CONFIG?: { tag?: string } }).KT_CONFIG?.tag) ?? ""),
    metaPixelId: z.string().trim().transform((s) => pixelId(s) ?? s).pipe(z.string().regex(/^(\d{8,20})?$/, "A Pixel ID contains only digits")).default(""),
    metaTestCode: s("", 40),
  }),
  policies: z.object({ shipping: s("", 20000), returns: s("", 20000), privacy: s("", 20000), terms: s("", 20000) }),
} as const;
export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]>;

/** Shoppers get settings with the first request. The admin page always reads the saved row. */
export async function getSettingFresh<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const v = IS_ADMIN ? (await db.setting!.findUnique({ where: { key } }))?.value : (await boot()).settings[key];
  return SETTINGS[key].parse(v ?? {}) as SettingValue<K>;
}
const kept = new Map<string, [unknown, unknown]>();
export const getSetting = async <K extends SettingKey>(key: K): Promise<SettingValue<K>> => {
  const raw = (await boot()).settings[key], hit = kept.get(key);
  if (hit && hit[0] === raw) return hit[1] as SettingValue<K>;
  const r = SETTINGS[key].safeParse(raw ?? {}), v = r.success ? r.data : SETTINGS[key].parse({}); kept.set(key, [raw, v]); return v as SettingValue<K>;
};

/** Who may edit each group. Everything not listed needs settings.manage. */
export const SETTING_PERMISSION: Partial<Record<SettingKey, Permission>> = { content: "content.manage", labels: "content.manage", i18n: "content.manage", popup: "marketing.manage", alerts: "marketing.manage", reviews: "reviews.manage" };

/** The words sent for each step of an order, or nothing where the owner switched that step off. */
export const stepWords = (a: SettingValue<"alerts">): Record<string, string | null> => ({ CONFIRMED: a.onConfirmed ? a.textConfirmed : null, PROCESSING: a.onProcessing ? a.textProcessing : null, SHIPPED: a.onShipped ? a.textShipped : null, DELIVERED: a.onDelivered ? a.textDelivered : null, CANCELLED: a.onCancelled ? a.textCancelled : null, REFUNDED: a.onRefunded ? a.textRefunded : null });

/** The shop's name for search engines and screen readers. With the name field left empty it is the one in the page titles ("%s – Korean Tone"). */
export const shopName = (site: { name: string }, seo: { titleTemplate: string }) => site.name.trim() || seo.titleTemplate.replace("%s", "").replace(/^[\s|–—:·-]+|[\s|–—:·-]+$/g, "");
export const getShopName = async () => { const [site, seo] = await Promise.all([getSetting("site"), getSetting("seo")]); return shopName(site, seo); };
