import regular from "../../fonts/HindSiliguri-Regular.ttf";
import semi from "../../fonts/HindSiliguri-SemiBold.ttf";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import "regenerator-runtime/runtime"; // fontkit expects this global; bundled builds do not provide it
import fontkit from "@pdf-lib/fontkit";
import type { Order, OrderItem } from "@prisma/client";
import { date, METHOD_LABEL, taka, titleCase } from "./format";
import { logoPng } from "./brand";
import { getSetting, getShopName } from "./settings";
import { themeColors } from "./theme";
import { appUrl } from "./mail";


const W = 595, H = 842, L = 48, R = W - 48;
const hex = (c: string) => rgb(...([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number]));

/** An A4 invoice in the store's own logo and colours, with the parcel and payment facts a courier or customer looks for. */
export async function invoicePdf(o: Order & { items: OrderItem[] }) {
  const [own, brand, rules] = await Promise.all([getSetting("site"), getSetting("brand"), getSetting("checkout")]), c = themeColors(brand), site = { ...own, name: await getShopName() };
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Hind Siliguri covers Latin, Bangla and the taka sign.
  const [reg, bold] = await Promise.all([regular, semi].map((b) => pdf.embedFont(b))) as [PDFFont, PDFFont];
  const ink = hex(c.ink), soft = hex(c.smoke), rule = hex(c.line), gold = hex(c.gold), pale = hex(c.ivory), white = rgb(1, 1, 1);
  const logo = await (brand.logo ? logoPng(brand.logo) : Promise.resolve(null)).then((f) => f && pdf.embedPng(f)).catch(() => null);
  const pages: PDFPage[] = []; let page!: PDFPage, y = 0;
  const put = (s: string, x: number, size = 10, f = reg, color = ink) => page.drawText(s, { x, y, size, font: f, color });
  const right = (s: string, x: number, size = 10, f = reg, color = ink) => put(s, x - f.widthOfTextAtSize(s, size), size, f, color);
  const wrap = (s: string, w: number, size = 10, f = reg) => {
    const out: string[] = [""];
    for (const word of s.replace(/\s+/g, " ").trim().split(" ")) {
      const t = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (f.widthOfTextAtSize(t, size) > w && out.at(-1)) out.push(word); else out[out.length - 1] = t;
    }
    // A single long word, such as a tracking link, is broken by letters instead of running off the page.
    return out.flatMap((l) => { const r: string[] = []; let k = ""; for (const ch of l) { if (f.widthOfTextAtSize(k + ch, size) > w) { r.push(k); k = ""; } k += ch; } return [...r, k]; });
  };
  const box = (x: number, top: number, w: number, h: number, color = pale, r = 10) => page.drawSvgPath(`M${r},0H${w - r}Q${w},0 ${w},${r}V${h - r}Q${w},${h} ${w - r},${h}H${r}Q0,${h} 0,${h - r}V${r}Q0,0 ${r},0Z`, { x, y: top, color });
  const sheet = () => { page = pdf.addPage([W, H]); pages.push(page); page.drawRectangle({ x: 0, y: H - 8, width: W, height: 8, color: ink }); page.drawRectangle({ x: 0, y: H - 10, width: W, height: 2, color: gold }); y = H - 62; };
  const heads = () => { box(L, y, R - L, 26, ink, 8); y -= 17; put("Item", L + 14, 9, bold, white); right("Qty", 372, 9, bold, white); right("Price", 456, 9, bold, white); right("Amount", R - 14, 9, bold, white); y -= 13; };

  sheet();
  if (logo) { const k = Math.min(210 / logo.width, 42 / logo.height); page.drawImage(logo, { x: L, y: y - 8, width: logo.width * k, height: logo.height * k }); } else put(site.name, L, 25, bold);
  right("Invoice", R, 27, bold);
  y -= 26; const from = y;
  for (const l of [...wrap(site.address, 230, 9), [site.phone, site.email].filter(Boolean).join("   ")]) if (l) { put(l, L, 9, reg, soft); y -= 13; }
  const after = y; y = from;
  for (const [k, v] of [["Number", o.number], ["Order date", date(o.createdAt)], ["Printed", date(new Date())]] as const) { right(v, R, 9.5, bold); right(k, R - 92, 9.5, reg, soft); y -= 14; }
  y = Math.min(y, after) - 12;

  const paid = ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"].includes(o.paymentStatus), top = y, half = (R - L - 14) / 2;
  const to = [o.phone, ...(o.email ? [o.email] : []), ...wrap(`${o.address}, ${o.city}, ${o.district}`, half - 32)], facts = [["Payment", METHOD_LABEL[o.paymentMethod]!], ["Order status", titleCase(o.status)], ...(o.courier ? [["Courier", o.courier]] : []), ...(o.trackingNumber ? [["Tracking no.", o.trackingNumber]] : [])] as [string, string][];
  const h = Math.max(54 + to.length * 14, 38 + facts.length * 16 + 26);
  box(L, top, half, h); box(L + half + 14, top, half, h);
  y = top - 21; put("Deliver to", L + 16, 9, reg, soft); y -= 18; put(wrap(o.customerName, half - 32, 12.5, bold)[0]!, L + 16, 12.5, bold);
  for (const l of to) { y -= 14; put(l, L + 16); }
  const x2 = L + half + 30; y = top - 21; put("Payment and delivery", x2, 9, reg, soft); y -= 2;
  for (const [k, v] of facts) { y -= 16; put(k, x2, 9.5, reg, soft); put(wrap(v, half - 116, 9.5, bold)[0]!, x2 + 84, 9.5, bold); }
  const word = o.paymentStatus === "UNPAID" ? (o.paymentMethod === "COD" ? `Collect ${taka(o.total)} on delivery` : "Not paid") : titleCase(o.paymentStatus), ww = bold.widthOfTextAtSize(word, 9.5) + 22;
  box(x2 - 2, top - h + 32, ww, 21, paid ? rgb(0.85, 0.94, 0.88) : rgb(0.99, 0.92, 0.8), 10); y = top - h + 17.5; put(word, x2 + 9, 9.5, bold, paid ? rgb(0.09, 0.36, 0.22) : rgb(0.47, 0.28, 0.03));
  y = top - h - 22; heads();

  for (const i of o.items) {
    const name = wrap(i.name, 262, 10.5, bold);
    if (y < 96 + name.length * 13) { sheet(); heads(); }
    y -= 13; right(String(i.quantity), 372); right(taka(i.unitPrice), 456); right(taka(i.unitPrice * i.quantity), R - 14, 10, bold);
    for (const [k, l] of name.entries()) { if (k) y -= 13; put(l, L + 14, 10.5, bold); }
    y -= 13; put(wrap(`${i.brandName}, ${i.variantName}, SKU ${i.sku}`, 270, 8.5)[0]!, L + 14, 8.5, reg, soft);
    y -= 11; page.drawLine({ start: { x: L, y }, end: { x: R, y }, thickness: 0.7, color: rule }); y -= 5;
  }
  const sums = [["Subtotal", taka(o.subtotal)], ...(o.discount ? [[`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`, `-${taka(o.discount)}`]] : []), ["Delivery charge", o.shipping ? taka(o.shipping) : "Free"]] as [string, string][];
  const terms = rules.invoiceTerms.split("\n").flatMap((l) => (l.trim() ? wrap(l, 236, 8.5) : [])).slice(0, 14);
  if (y < 130 + Math.max(sums.length * 17 + 50, terms.length * 12 + 34)) sheet();
  const base = y; y -= 16;
  for (const [k, v] of sums) { put(k, 330, 10, reg, soft); right(v, R - 14); y -= 17; }
  box(316, y + 8, R - 316, 34, ink, 10); y -= 14; put("Total", 330, 12, bold, white); right(taka(o.total), R - 14, 14, bold, white);
  const low = y; y = base - 16;
  if (terms.length) { put("Please note", L, 9.5, bold); for (const l of terms) { y -= 12; put(l, L, 8.5, reg, soft); } }
  y = Math.min(y, low) - 40;
  if (rules.invoiceNote) for (const l of wrap(rules.invoiceNote.replaceAll("{store}", site.name), R - L, 11, bold)) { put(l, L, 11, bold); y -= 16; }
  for (const [n, g] of pages.entries()) { page = g; y = 34; page.drawLine({ start: { x: L, y: 50 }, end: { x: R, y: 50 }, thickness: 0.7, color: gold }); put(appUrl().replace(/^https?:\/\//, ""), L, 8.5, reg, soft); right(pages.length > 1 ? `${o.number}, page ${n + 1} of ${pages.length}` : o.number, R, 8.5, reg, soft); }
  pdf.setTitle(`Invoice ${o.number}`); pdf.setAuthor(site.name);
  return pdf.save();
}
