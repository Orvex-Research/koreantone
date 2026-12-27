import { ApiError, useUi } from "../lib/client";
import { db } from "../lib/db";
import { dateTime, METHOD_LABEL } from "../lib/format";
import { invoicePdf } from "../lib/invoice";
import { appUrl, BASE } from "../lib/mail";
import { rpc } from "../lib/sb";
import { plain } from "../lib/describe";
import { abs } from "../lib/seo";
import { getSetting, getShopName } from "../lib/settings";
/** Everything a visitor or the owner can download is made here, in their own browser. */
const give = (d: BlobPart, name: string, type: string) => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([d], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60_000); };
/** An apostrophe stops spreadsheet programs from running text a customer typed as a formula. */
const cell = (v: unknown) => { let s = v == null ? "" : String(v); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
const all = async (t: string, o: object) => { const out: any[] = []; for (let skip = 0; ; skip += 500) { const r = await db[t]!.findMany({ ...o, skip, take: 500 }); out.push(...r); if (r.length < 500) return out; } };
async function csv(type: string, days: number) {
  const since = new Date(Date.now() - days * 86400_000); let rows: unknown[][];
  if (type === "orders") rows = [["Order", "Date", "Status", "Payment", "Method", "Customer", "Phone", "Email", "Address", "City", "District", "Items", "Subtotal", "Discount", "Delivery", "Total", "Coupon", "Tracking"], ...(await all("order", { where: { createdAt: { gte: since } }, orderBy: [{ createdAt: "desc" }, { id: "asc" }], include: { items: true } })).map((x) => [x.number, dateTime(x.createdAt), x.status, x.paymentStatus, METHOD_LABEL[x.paymentMethod], x.customerName, x.phone, x.email, x.address, x.city, x.district, x.items.map((i: any) => `${i.quantity} x ${i.name} (${i.variantName})`).join("; "), x.subtotal, x.discount, x.shipping, x.total, x.couponCode, x.trackingNumber])];
  else if (type === "customers") rows = [["Name", "Email", "Phone", "Joined", "Paid orders", "Spent"], ...(await all("user", { include: { orders: { where: { paymentStatus: "PAID" }, select: { total: true } } }, orderBy: [{ createdAt: "desc" }, { id: "asc" }] })).map((x) => [x.name, x.email, x.phone, dateTime(x.createdAt), x.orders.length, x.orders.reduce((s: number, o: any) => s + o.total, 0)])];
  else if (type === "inventory") rows = [["SKU", "Product", "Brand", "Variant", "Price", "In stock", "Low-stock level"], ...(await all("productVariant", { include: { product: { include: { brand: true } }, inventory: true }, orderBy: { sku: "asc" } })).map((x) => { const i = Array.isArray(x.inventory) ? x.inventory[0] : x.inventory; return [x.sku, x.product.name, x.product.brand.name, x.name, x.product.effectivePrice + x.priceDelta, i?.quantity ?? 0, i?.lowStock ?? 0]; })];
  else rows = [["Date", "Orders", "Revenue"], ...(await rpc<any[]>("kt_sales", { days: Math.min(days, 366) })).map((x) => [x.day, x.orders, x.revenue])];
  give("\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), `koreantone-${type}-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
}
const x = (s: string | number) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
async function sitemap() {
  const live = { status: "PUBLISHED" }, [p, c, b, br, ing, links] = await Promise.all([all("product", { where: live, select: { id: true, slug: true, updatedAt: true, brandId: true, images: { select: { url: true }, orderBy: { sort: "asc" } }, categories: { select: { id: true, parentId: true } } }, orderBy: { id: "asc" } }), db.category!.findMany({ where: { active: true } }), db.blogPost!.findMany({ where: { ...live, publishedAt: { lte: new Date() } } }), db.brand!.findMany({ where: { active: true } }), db.ingredient!.findMany(), db.productIngredient!.findMany({ select: { ingredientId: true } })]);
  const cats = new Set(p.flatMap((q) => q.categories.flatMap((k: any) => [k.id, k.parentId]))), brands = new Set(p.map((q) => q.brandId)), used = new Set(links.map((l) => l.ingredientId));
  const row = (path: string, at?: Date | null, img: (string | null)[] = []) => `<url><loc>${x(appUrl(path))}</loc>${at ? `<lastmod>${new Date(at).toISOString().slice(0, 10)}</lastmod>` : ""}${img.filter(Boolean).map((i) => `<image:image><image:loc>${x(abs(i!))}</image:loc></image:image>`).join("")}</url>`;
  // Empty categories, brands and ingredients are left out: only pages worth landing on.
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[...["/", "/shop", "/collections", "/about", "/contact", "/faq", "/journal", "/policies/shipping", "/policies/returns", "/policies/privacy", "/policies/terms"].map((u) => row(u)), ...c.filter((k) => cats.has(k.id)).map((k) => row(`/category/${k.slug}`, null, [k.image])), ...p.map((q) => row(`/product/${q.slug}`, q.updatedAt, q.images.map((i: any) => i.url))), ...br.filter((k) => brands.has(k.id)).map((k) => row(`/brand/${k.slug}`)), ...ing.filter((k) => used.has(k.id)).map((k) => row(`/ingredient/${k.slug}`, null, [k.image])), ...b.map((k) => row(`/journal/${k.slug}`, k.updatedAt, [k.cover]))].join("\n")}\n</urlset>`;
}
async function feed() {
  const [site, items] = await Promise.all([getSetting("site"), all("product", { where: { status: "PUBLISHED" }, orderBy: { id: "asc" }, include: { brand: true, images: { orderBy: { sort: "asc" } }, categories: true, variants: { where: { active: true }, orderBy: { sort: "asc" }, include: { inventory: true } } } })]);
  const rows = items.flatMap((p) => (p.images.length ? p.variants.map((v: any) => `<item><g:id>${x(v.sku)}</g:id><g:item_group_id>${x(p.id)}</g:item_group_id><g:title>${x(p.variants.length > 1 ? `${p.name}, ${v.name}` : p.name)}</g:title><g:description>${x(plain(p.description, p.name) || p.tagline || p.name)}</g:description><g:link>${x(appUrl(`/product/${p.slug}`))}</g:link><g:image_link>${x(abs(p.images[0].url))}</g:image_link><g:availability>${(v.inventory?.quantity ?? 0) > 0 ? "in stock" : "out of stock"}</g:availability><g:price>${p.price + v.priceDelta} BDT</g:price>${p.salePrice ? `<g:sale_price>${p.salePrice + v.priceDelta} BDT</g:sale_price>` : ""}<g:brand>${x(p.brand.name)}</g:brand><g:condition>new</g:condition><g:identifier_exists>no</g:identifier_exists></item>`) : []));
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${x(await getShopName())}</title><link>${x(appUrl())}</link><description>${x(site.tagline)}</description>${rows.join("")}</channel></rss>`;
}
export async function download(url: string) {
  const say = useUi.getState().say, u = new URL(url, "http://x"), p = u.pathname.split("/").slice(2);
  try {
    if (p[0] === "files") {
      if (p[1] === "robots.txt") { const { index } = await getSetting("seo"); return give(index ? `User-agent: *\nDisallow: /admin.html\nDisallow: /account.html\nDisallow: /checkout.html\nDisallow: /cart.html\nDisallow: /order.html\n\nSitemap: ${BASE}sitemap.xml\n` : "User-agent: *\nDisallow: /\n", "robots.txt", "text/plain"); }
      return give(p[1] === "feed.xml" ? await feed() : await sitemap(), p[1]!, "application/xml");
    }
    if (p[1] === "export") return await csv(p[2]!, Number(u.searchParams.get("days")) || 365);
    say("Preparing your invoice");
    const o = p[0] === "admin" ? await db.order!.findUnique({ where: { id: p[2] }, include: { items: true } }) : await rpc<any>("kt_view", { num: p[1], k: u.searchParams.get("key") });
    if (!o) throw new ApiError("Order not found.", 404);
    give(await invoicePdf(o) as unknown as BlobPart, `invoice-${o.number}.pdf`, "application/pdf");
  } catch (e) { say((e as Error).message, true); }
}
