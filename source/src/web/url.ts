/** The site is a folder of plain files. Inside the code pages keep short names such as /product/rose-serum, and this file turns them into product.html?p=rose-serum and back. */
export const PAGES = ["index", "shop", "product", "category", "collections", "brand", "ingredient", "cart", "checkout", "order", "login", "register", "forgot", "reset", "account", "track", "about", "contact", "journal", "policies", "faq", "wishlist", "compare", "admin", "404"];
/** Pages that exist as their own file online, written at deploy time. They get a short address: product/rose-serum. */
const SET = (window as unknown as { KT_CONFIG?: { pages?: Record<string, string[]>; /** The host finds shop.html under /shop, so addresses go without .html. */ short?: boolean } }).KT_CONFIG, OWN: Record<string, string[]> = SET?.pages ?? {}, NESTED = ["product", "category", "brand", "ingredient", "journal", "policies"];
const ASSET = /^\/(scenes|products|draco|icons)\//;
const tidy = (q: URLSearchParams) => { const s = q.toString().replace(/%2F/g, "/").replace(/%3A/g, ":"); return s ? `?${s}` : ""; };
export function toHref(l: string): string {
  if (l.startsWith("?")) { const h = here(); return toHref(h.pathname + l); }
  if (!l.startsWith("/") || l.startsWith("//") || l.startsWith("/api/")) return l;
  if (ASSET.test(l)) return l.slice(1);
  const u = new URL(l, "http://x"), [a, ...rest] = u.pathname.split("/").filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  if (a && /\.\w+$/.test(a)) return l.slice(1);
  const file = !a ? "index" : PAGES.includes(a) ? a : "404", out = new URLSearchParams(), p = rest.join("/");
  const own = !!p && !!a && !!OWN[a]?.includes(p);
  if (p && !own) out.set(a === "order" ? "number" : "p", a === "admin" ? `/${p}` : p);
  u.searchParams.forEach((v, k) => out.append(k, v));
  return `${own ? `${a}/${encodeURIComponent(p)}` : !SET?.short ? `${file}.html` : file === "index" ? "./" : file}${tidy(out)}${u.hash}`;
}
/** The key of an order opens it for anyone, and Google and Facebook read the address of each page. So the key is kept in this browser and taken out of the address. */
export const hush = (href: string) => (window as unknown as { KT_HUSH?: (h: string) => string }).KT_HUSH?.(href) ?? href;
const keyFor = (n: string) => { try { return (JSON.parse(localStorage.getItem("kt-keys") ?? "{}") as Record<string, string>)[n] ?? null; } catch { return null; } };
export type Spot = { pathname: string; search: URLSearchParams; hash: string };
export function fromUrl(url: string | URL): Spot | null {
  const u = new URL(url, document.baseURI), dir = new URL(".", document.baseURI);
  if (u.protocol !== dir.protocol || u.host !== dir.host) return null;
  if (!u.pathname.startsWith(dir.pathname)) return null;
  const [first = "", ...deep] = u.pathname.slice(dir.pathname.length).split("/").filter(Boolean).map((x) => x.replace(/\.html$/, "")), name = first || "index";
  if (!PAGES.includes(name) || (deep.length && (deep.length > 1 || !NESTED.includes(name)))) return null;
  const q = new URLSearchParams(u.search), k = name === "order" && q.has("number") ? "number" : "p", p = (deep[0] ? decodeURIComponent(deep[0]) : q.get(k) ?? "").replace(/^\/+/, ""); q.delete(k);
  if (name === "order" && p && !q.has("key")) { const own = keyFor(p); if (own) q.set("key", own); }
  return { pathname: name === "index" ? "/" : `/${name}${p ? `/${p.split("/").map(encodeURIComponent).join("/")}` : ""}`, search: q, hash: u.hash };
}
export const here = (): Spot => fromUrl(location.href) ?? { pathname: "/404", search: new URLSearchParams(), hash: "" };
export const asset = (s: string) => (s.startsWith("/") && !s.startsWith("//") ? s.slice(1) : s);
export const IS_ADMIN = /\/admin(\.html)?$/.test(location.pathname);
