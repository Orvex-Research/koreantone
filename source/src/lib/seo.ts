import { cached } from "./cache";
import type { ProductCard, ProductDetail } from "./catalog";
import type { Qa } from "./content";
import { db } from "./db";
import { plain } from "./describe";
import { taka } from "./format";
import { boot } from "./boot";
import { appUrl } from "./mail";
import { asset } from "../web/url";
import { shopName, type SettingValue } from "./settings";

export const abs = (u: string) => new URL(asset(u), `${appUrl()}/`).href;
/** Replaces {name}-style words in the patterns set under Admin, SEO. */
export const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "").replace(/\s+/g, " ").replace(/\s+([.,:])/g, "$1").trim();
/** Cuts at a word, at the length Google shows. */
export const clip = (s: string, n = 158) => { const t = s.replace(/\s+/g, " ").trim(); return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…`; };

type Seo = SettingValue<"seo">;
export const productMeta = (p: { name: string; brand: string; tagline: string; description: string; now: number; seoTitle: string | null; seoDescription: string | null }, s: Seo) => {
  const v = { name: p.name, brand: p.brand, price: taka(p.now), text: plain(p.description, p.name) || p.tagline };
  return { title: p.seoTitle || fill(s.productTitle, v), description: p.seoDescription || clip(fill(s.productDescription, v)) };
};
type Cat = { name: string; slug: string; description: string; image: string | null; seoTitle: string | null; seoDescription: string | null };
export const categoryMeta = (c: Cat, s: Seo) => ({ title: c.seoTitle || fill(s.categoryTitle, { name: c.name }), description: c.seoDescription || clip(`${c.description} Shop ${c.name.toLowerCase()} online with delivery across Bangladesh.`) });

const zoneRows = cached("zones", () => db.shippingZone.findMany({ where: { active: true }, orderBy: { sort: "asc" } }));
const returns = (s: Seo) => (s.returnDays ? { "@type": "MerchantReturnPolicy", applicableCountry: "BD", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: s.returnDays, returnMethod: "https://schema.org/ReturnByMail", returnFees: `https://schema.org/${s.returnFees === "free" ? "FreeReturn" : "ReturnFeesCustomerResponsibility"}`, merchantReturnLink: appUrl("/policies/returns") } : undefined);
const shipping = (zones: any[], price: number) => zones.map((z) => {
  const d = z.eta.match(/\d+/g)?.map(Number) ?? [];
  return {
    "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", currency: "BDT", value: z.freeOver && price >= z.freeOver ? 0 : z.charge },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "BD" },
    ...(d.length && /day/i.test(z.eta) && { deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" }, transitTime: { "@type": "QuantitativeValue", minValue: d[0], maxValue: d.at(-1), unitCode: "DAY" } } }),
  };
});
export function productLd(p: ProductDetail, s: Seo, zones: any[]) {
  const real = p.reviewList.filter((r) => !r.isDemo);
  // The dearest zone is the honest one to quote when the shopper's district isn't known.
  const far = [...zones].sort((a, b) => b.charge - a.charge).slice(0, 1), url = appUrl(`/product/${p.slug}`);
  return {
    "@context": "https://schema.org", "@type": "Product", "@id": `${url}#product`, name: p.name, description: plain(p.description, p.name) || p.tagline, sku: p.variants[0]?.sku, category: p.categories.find((c) => c.kind === "CATEGORY")?.name, brand: { "@type": "Brand", name: p.brand }, image: p.images.map((i) => abs(i.url)),
    ...(p.skinTypes.length && { audience: { "@type": "PeopleAudience", audienceType: p.skinTypes.map((t) => `${t} skin`).join(", ") } }),
    offers: p.variants.map((v) => ({ "@type": "Offer", sku: v.sku, name: v.name, url, priceCurrency: "BDT", price: p.now + v.delta, availability: `https://schema.org/${v.stock > 0 ? "InStock" : "OutOfStock"}`, itemCondition: "https://schema.org/NewCondition", seller: { "@id": appUrl("/#store") }, ...(far.length && { shippingDetails: shipping(far, p.now + v.delta) }), hasMerchantReturnPolicy: returns(s) })),
    // Sample reviews never reach search engines.
    ...(real.length && { aggregateRating: { "@type": "AggregateRating", ratingValue: (real.reduce((n, r) => n + r.rating, 0) / real.length).toFixed(1), reviewCount: real.length }, review: real.slice(0, 5).map((r) => ({ "@type": "Review", author: { "@type": "Person", name: r.authorName }, datePublished: r.createdAt.slice(0, 10), reviewRating: { "@type": "Rating", ratingValue: r.rating }, reviewBody: r.body })) }),
  };
}
export const listLd = (name: string, description: string, path: string, items: ProductCard[]) => ({
  "@context": "https://schema.org", "@type": "CollectionPage", name, description, url: appUrl(path), isPartOf: { "@id": appUrl("/#website") },
  mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: appUrl(`/product/${p.slug}`), name: p.name })) },
});
export const faqLd = (faq: Qa[]) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
/** The ways people type the name: written as one word, and as the address. */
const otherNames = (n: string) => [n.replace(/\s+/g, ""), new URL(appUrl("/")).host.replace(/^www\./, "")].filter((x) => x && x !== n);
export const storeLd = (site: SettingValue<"site">, s: Seo, _v: string) => ({
  "@context": "https://schema.org", "@graph": [
    { "@type": "OnlineStore", "@id": appUrl("/#store"), name: shopName(site, s), url: appUrl("/"), description: site.tagline, logo: document.querySelector("link[rel=apple-touch-icon]") ? abs("/icons/icon-512.png") : undefined, image: s.ogImage ? abs(s.ogImage) : undefined, areaServed: { "@type": "Country", name: "Bangladesh" }, currenciesAccepted: "BDT",
      sameAs: [site.instagram, site.facebook, site.youtube].filter((u) => /^https:\/\//.test(u)), ...(site.address && { address: { "@type": "PostalAddress", streetAddress: site.address, addressCountry: "BD" } }), ...((site.phone || site.email) && { contactPoint: { "@type": "ContactPoint", contactType: "customer service", telephone: site.phone || undefined, email: site.email || undefined, areaServed: "BD" } }), hasMerchantReturnPolicy: returns(s) },
    { "@type": "WebSite", "@id": appUrl("/#website"), name: shopName(site, s), alternateName: otherNames(shopName(site, s)), url: appUrl("/"), publisher: { "@id": appUrl("/#store") }, inLanguage: s.lang, potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${appUrl("/shop")}?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
  ],
});

export type Check = { ok: boolean; title: string; help: string; href?: string; weight: number; items?: { name: string; href: string }[] };
/** Everything the SEO page in admin checks, worst first. */
export async function audit(seo: Seo, site: SettingValue<"site">, faq: Qa[]): Promise<{ score: number; checks: Check[] }> {
  const [products, cats, posts, sample, real] = await Promise.all([
    db.product.findMany({ where: { status: "PUBLISHED" }, select: { id: true, name: true, description: true, tagline: true, isDemo: true, images: { select: { alt: true } }, _count: { select: { ingredients: true } } } }),
    db.category.findMany({ where: { active: true }, select: { name: true, guide: true, description: true, faq: true } }), db.blogPost.count({ where: { status: "PUBLISHED" } }), db.review.count({ where: { isDemo: true } }), db.review.count({ where: { isDemo: false, status: "APPROVED" } }),
  ]);
  const list = (f: (p: (typeof products)[number]) => boolean) => products.filter(f).map((p) => ({ name: p.name, href: `/admin/products/${p.id}` })), url = appUrl();
  const thin = list((p) => p.description.length < 120), noAlt = list((p) => !p.images.length || p.images.some((i) => i.alt.trim().length < 4)), demo = list((p) => p.isDemo), bare = cats.filter((c) => c.guide.length < 200).map((c) => ({ name: c.name, href: `/admin/categories?q=${encodeURIComponent(c.name)}` }));
  const c = (ok: boolean, weight: number, title: string, help: string, href?: string, items?: Check["items"]): Check => ({ ok, weight, title, help, href, items });
  const checks = [
    c(seo.index && !site.maintenance, 15, "Search engines may list the store", "Turn listing on below, and maintenance mode off."),
    c(/^https:\/\//.test(url) && !/localhost/.test(url), 12, "The site runs on your own https address", "Write https://koreantone.com as site in config.js, and open the site there.") ,
    c(!!seo.googleVerification, 10, "Google Search Console is connected", "Add the site at search.google.com/search-console, paste the code below, then submit the sitemap from the card on this page."),
    c(!demo.length, 10, "Only real products are published", "Replace the sample products with your own.", "/admin/products", demo),
    c(!sample, 6, "No sample reviews on the site", "Sample reviews are hidden from Google, but shoppers can see them.", "/admin/reviews"),
    c(seo.title.length >= 30 && seo.title.length <= 65, 6, "Homepage title is 30 to 65 characters", `It has ${seo.title.length}.`),
    c(seo.description.length >= 80 && seo.description.length <= 165, 5, "Homepage description is 80 to 165 characters", `It has ${seo.description.length}.`),
    c(!!products.length && !thin.length, 10, "Every product has a full description", "Write at least two sentences in your own words.", undefined, thin),
    c(!!products.length && !noAlt.length, 5, "Every product photo is described", "Fill in the description under each image.", undefined, noAlt),
    c(!!cats.length && !bare.length, 8, "Every category has a buying guide", "A few helpful paragraphs help the category page rank.", "/admin/categories", bare),
    c(posts >= 6, 5, "At least six journal articles", `You have ${posts}. Answer the questions your customers search for.`, "/admin/posts"),
    c(!!site.phone && !!site.address, 3, "Phone and address are filled in", "They help Google and shoppers trust the store.", "/admin/settings"),
    c(!!(site.facebook && site.instagram), 2, "Facebook and Instagram are linked", "Add both profile links.", "/admin/settings"),
    c(real >= 5, 3, "At least five real customer reviews", `You have ${real}. Star ratings can show in Google once real reviews arrive.`, "/admin/reviews"), c(faq.length >= 3, 2, "The questions page is filled in", "Add at least three questions.", "/admin/pages"),
  ];
  const all = checks.reduce((n, x) => n + x.weight, 0), got = checks.reduce((n, x) => n + (x.ok ? x.weight : 0), 0);
  return { score: Math.round((got / all) * 100), checks: checks.sort((a, b) => Number(a.ok) - Number(b.ok) || b.weight - a.weight) };
}
export const getZones = async (): Promise<any[]> => (await boot()).zones ?? zoneRows();
