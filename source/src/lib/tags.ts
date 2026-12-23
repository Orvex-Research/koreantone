/** Reads the ID out of whatever was pasted: the bare ID or the whole code Google or Facebook shows. */
export const googleId = (s: string) => /\b(GTM-[A-Z0-9]{4,12}|G-[A-Z0-9]{6,14}|GT-[A-Z0-9]{5,14}|AW-\d{6,14})\b/i.exec(s)?.[1]?.toUpperCase() ?? null;
export const pixelId = (s: string) => (/^\s*(\d{8,20})\s*$/.exec(s) ?? /init['"]\s*,\s*['"](\d{8,20})/.exec(s) ?? /facebook\.com\/tr\?id=(\d{8,20})/.exec(s))?.[1] ?? null;

type Win = { KT_TAG?: string; KT_SHY?: number; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: ((...a: unknown[]) => void) & Record<string, unknown>; _fbq?: unknown };
const w = () => window as unknown as Win, script = (src: string) => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.append(s); };
let ready = false; const early: [string, object, string | undefined][] = [], done = new Set<string>();

export function startTags(google: string, pixel: string) {
  const x = w();
  // The tag usually stands in the page already, written there when the site was published. This is for a tag that was saved since.
  if (google && !done.has(google)) {
    done.add(google);
    if (x.KT_TAG !== google) {
      x.dataLayer ??= []; x.gtag ??= function () { x.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
      if (x.KT_SHY) x.gtag("set", { page_location: location.origin + location.pathname });
      x.gtag("js", new Date()); if (!google.startsWith("GTM-")) x.gtag("config", google);
      script(`https://www.googletagmanager.com/${google.startsWith("GTM-") ? "gtm.js" : "gtag/js"}?id=${google}`);
    }
  }
  if (pixel && !done.has(pixel) && !x.KT_SHY) {
    done.add(pixel);
    if (!x.fbq) { const f = function (...a: unknown[]) { const m = f as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] }; if (m.callMethod) m.callMethod(...a); else m.queue.push(a); } as unknown as NonNullable<Win["fbq"]>; Object.assign(f, { push: f, loaded: true, version: "2.0", queue: [], disablePushState: true }); x.fbq = f; x._fbq ??= f; script("https://connect.facebook.net/en_US/fbevents.js"); }
    // Without this Facebook also collects the text of every button that is pressed.
    x.fbq("set", "autoConfig", false, pixel); x.fbq("init", pixel); x.fbq("track", "PageView");
  }
  if (!ready) { ready = true; for (const e of early.splice(0)) track(...e); }
}

const NAMES: Record<string, string> = { ViewContent: "view_item", AddToCart: "add_to_cart", AddToWishlist: "add_to_wishlist", InitiateCheckout: "begin_checkout", Purchase: "purchase", Search: "search", CompleteRegistration: "sign_up", Lead: "generate_lead", Contact: "contact" };
type Shop = { content_ids?: string[]; content_name?: string; contents?: { id: string; quantity: number; item_price?: number }[]; currency?: string; value?: number; order_id?: string; search_string?: string };
/** Tells Google and Facebook the same thing, each in its own words. */
export function track(event: string, data: object = {}, eventID?: string) {
  if (!ready) { if (early.length < 20) early.push([event, data, eventID]); return; }
  const x = w(); x.fbq?.("track", event, data, eventID ? { eventID } : undefined);
  const name = NAMES[event], d = data as Shop; if (!name || !x.gtag) return;
  const items = (d.contents ?? d.content_ids?.slice(0, 1).map((id) => ({ id, quantity: 1, item_price: d.value })) ?? []).map((i) => ({ item_id: i.id, quantity: i.quantity, ...(d.content_name && { item_name: d.content_name }), ...(i.item_price !== undefined && { price: i.item_price }) }));
  x.gtag("event", name, { ...(items.length && { items }), ...(d.value !== undefined && { value: d.value, currency: d.currency ?? "BDT" }), ...(d.order_id && { transaction_id: d.order_id }), ...(d.search_string && { search_term: d.search_string }) });
}
/** Google sees moves between pages by itself, Facebook has to be told. */
export const pageSeen = () => { w().fbq?.("track", "PageView"); };
