import { cached } from "./cache";
import { getSetting, shopName } from "./settings";
import { asset } from "../web/url";
export type BrandView = { name: string; /** said for the logo, also when no name is written beside it */ alt: string; logo: string | null; /** the small square mark */ icon: string | null; logoLight: string | null; ratio: number; ratioLight: number; height: number; line1: string; line2: string; v: string; headerOn?: boolean; footerOn?: boolean; footer?: { src: string; ratio: number } | null; bottomOn?: boolean; bottom?: { src: string; ratio: number } | null };
const open = (u: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = no; i.src = u.startsWith("data:") ? u : asset(u); });
const size = (i: HTMLImageElement) => (i.naturalWidth && i.naturalHeight ? i.naturalWidth / i.naturalHeight : 4);
/** Paints a logo in one colour on a canvas. A photo without transparency would become a solid block, so it is left alone. */
export function paint(i: HTMLImageElement, colour?: string, height = 220) {
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!; c.height = Math.min(height, i.naturalHeight || height); c.width = Math.round(c.height * size(i)); g.drawImage(i, 0, 0, c.width, c.height);
  if (colour) { const d = g.getImageData(0, 0, c.width, c.height).data; let clear = false; for (let n = 3; n < d.length; n += 40) if (d[n]! < 200) { clear = true; break; } if (clear) { g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); } }
  return c;
}
export const logoPng = async (u: string) => { const c = paint(await open(u), undefined, 320), b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png")); return b && new Uint8Array(await b.arrayBuffer()); };
/** Cuts away the empty border many logo files carry, so the mark lines up with the text beside it. */
function trim(i: HTMLImageElement): HTMLCanvasElement | null {
  const c = paint(i, undefined, 480), { width: w, height: h } = c, d = c.getContext("2d")!.getImageData(0, 0, w, h).data; let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]! > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0 || (x1 - x0 + 1) * (y1 - y0 + 1) > w * h * 0.94) return null;
  const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext("2d")!.drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
}
type Mark = { src: string; ratio: number; white: string };
const mark = cached("mark", async (u: string): Promise<Mark | null> => {
  try {
    const i = await open(u); let src = u, ratio = size(i), white = u;
    try { const t = trim(i); if (t) { src = t.toDataURL("image/png"); ratio = t.width / t.height; } const j = t ? await open(src) : i; white = paint(j, "#ffffff").toDataURL("image/png"); } catch { /* a file from another site may not be read back */ }
    return { src, ratio, white };
  } catch { return null; }
});
export const getBrand = async (): Promise<BrandView> => {
  const [b, site, seo] = await Promise.all([getSetting("brand"), getSetting("site"), getSetting("seo")]), get = (u: string | null) => (u ? mark(u) : null), [a, l, f, w, i] = await Promise.all([get(b.logo), get(b.logoLight), /* The footer is always dark. The ordinary logo chosen for it again would vanish there, so the one for dark backgrounds stands in. */ get(b.footerLogo === b.logo ? null : b.footerLogo), get(b.bottomImage), get(b.icon)]);
  return { name: site.name, alt: shopName(site, seo), logo: a?.src ?? null, icon: i?.src ?? a?.src ?? null, logoLight: l?.src ?? a?.white ?? null, ratio: a?.ratio ?? 0, ratioLight: l?.ratio ?? a?.ratio ?? 0, height: b.logoHeight, line1: b.labelLine1, line2: b.labelLine2, v: "", headerOn: b.headerOn, footerOn: b.footerOn, footer: f && { src: f.src, ratio: f.ratio }, bottomOn: b.bottomOn, bottom: w && { src: w.src, ratio: w.ratio } };
};
