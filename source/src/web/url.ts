/** The site is a folder of plain files. Inside the code pages keep short names such as /product/rose-serum, and this file turns them into product.html?p=rose-serum and back. */
export const PAGES = ["index", "shop", "product", "category", "collections", "brand", "ingredient", "cart", "checkout", "order", "login", "register", "forgot", "reset", "account", "track", "about", "contact", "journal", "policies", "faq", "wishlist", "compare", "admin", "404"];
const ASSET = /^\/(scenes|products|draco|icons)\//;
const tidy = (q: URLSearchParams) => { const s = q.toString().replace(/%2F/g, "/").replace(/%3A/g, ":"); return s ? `?${s}` : ""; };
export function toHref(l: string): string {
  if (l.startsWith("?")) { const h = here(); return toHref(h.pathname + l); }
  if (!l.startsWith("/") || l.startsWith("//") || l.startsWith("/api/")) return l;
  if (ASSET.test(l)) return l.slice(1);
  const u = new URL(l, "http://x"), [a, ...rest] = u.pathname.split("/").filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  if (a && /\.\w+$/.test(a)) return l.slice(1);
  const file = !a ? "index" : PAGES.includes(a) ? a : "404", out = new URLSearchParams(), p = rest.join("/");
  if (p) out.set(a === "order" ? "number" : "p", a === "admin" ? `/${p}` : p);
  u.searchParams.forEach((v, k) => out.append(k, v));
  return `${file}.html${tidy(out)}${u.hash}`;
}
export type Spot = { pathname: string; search: URLSearchParams; hash: string };
export function fromUrl(url: string | URL): Spot | null {
  const u = new URL(url, document.baseURI), dir = new URL(".", document.baseURI);
  if (u.protocol !== dir.protocol || u.host !== dir.host) return null;
  const name = u.pathname.slice(u.pathname.lastIndexOf("/") + 1).replace(/\.html$/, "") || "index";
  if (!u.pathname.startsWith(dir.pathname) || !PAGES.includes(name)) return null;
  const q = new URLSearchParams(u.search), k = name === "order" && q.has("number") ? "number" : "p", p = (q.get(k) ?? "").replace(/^\/+/, ""); q.delete(k);
  return { pathname: name === "index" ? "/" : `/${name}${p ? `/${p.split("/").map(encodeURIComponent).join("/")}` : ""}`, search: q, hash: u.hash };
}
export const here = (): Spot => fromUrl(location.href) ?? { pathname: "/404", search: new URLSearchParams(), hash: "" };
export const asset = (s: string) => (s.startsWith("/") && !s.startsWith("//") ? s.slice(1) : s);
export const IS_ADMIN = /\/admin(\.html)?$/.test(location.pathname);
