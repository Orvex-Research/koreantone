import { z } from "zod";
import { bad, check, nudge } from "./api";
import { getAdmin } from "./auth";
import { db } from "./db";
import { DISTRICTS } from "./districts";
import { fieldSchema, safeUrl } from "./fields";
import { SKIN_TYPES } from "./format";
import { modelSchema } from "./model3d";
import { SITE_PHOTOS } from "./photos";
import { RESOURCES } from "./resources";
import { fail, guest, rpc, sb, server } from "./sb";
import { SECTION_TYPES } from "./sections";
import { getSettingFresh, SETTINGS, type SettingKey } from "./settings";
import starter from "./starter.json";
import { removeStored, upload } from "./storage";
import { password, text } from "./validators";
type H = (b: any, id: string, q: URLSearchParams) => Promise<unknown>;
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"), idS = z.string().min(1).max(40), nul = z.preprocess((v) => (v === "" ? null : v), safeUrl.nullable()), nulText = (n: number) => z.preprocess((v) => (v === "" ? null : v), z.string().trim().max(n).nullable());
export const productSchema = z.object({
  name: text(160, "Name"), slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes").max(100),
  brandId: z.string().min(1, "Choose a brand").max(40), tagline: z.string().trim().max(200), description: z.string().trim().max(8000), benefits: z.array(text(200, "Benefit")).max(12), skinTypes: z.array(z.enum(SKIN_TYPES as [string, ...string[]])), howToUse: z.string().trim().max(4000),
  price: z.number({ error: "Enter a price" }).int().min(1, "Enter a price").max(1_000_000), salePrice: z.number().int().min(1).nullable(), status: z.enum(["DRAFT", "PUBLISHED"]), featured: z.boolean(), modelShape: z.string().max(20), modelTint: hex, modelCap: hex, modelUrl: nul, model3dId: z.preprocess((v) => v || null, z.string().max(40).nullable()), videoUrl: nul,
  seoTitle: nulText(120), seoDescription: nulText(300), categoryIds: z.array(idS).min(1, "Choose at least one category"), ingredientIds: z.array(idS), images: z.array(z.object({ url: safeUrl, alt: z.string().trim().max(200) })).max(12),
  variants: z.array(z.object({ id: idS.optional(), name: text(60, "Variant name"), sku: z.string().trim().toUpperCase().min(1, "SKU is required").max(40), priceDelta: z.number().int().min(-1_000_000).max(1_000_000), swatch: z.preprocess((v) => (v === "" ? null : v), hex.nullable()), active: z.boolean(), stock: z.number().int().min(0).max(1_000_000), lowStock: z.number().int().min(0).max(100_000) })).min(1, "Add at least one variant").max(40),
}).superRefine((d, c) => {
  const no = (path: string[], message: string) => c.addIssue({ code: "custom", path, message });
  if (d.salePrice !== null && d.salePrice >= d.price) no(["salePrice"], "The sale price must be lower than the price");
  if (new Set(d.variants.map((v) => v.sku)).size !== d.variants.length) no(["variants"], "Each variant needs its own SKU");
  d.variants.forEach((v, i) => { if ((d.salePrice ?? d.price) + v.priceDelta < 1) no([`variants.${i}.priceDelta`], "This makes the price zero or less"); });
  if (d.status === "PUBLISHED" && !d.images.length) no(["images"], "Add an image before publishing");
});
function rules(key: string, d: any, id?: string) {
  if (d.startsAt && d.endsAt && d.endsAt <= d.startsAt) bad("The end date must be after the start date.", { endsAt: "Must be after the start" });
  if (key === "coupons") { d.code = d.code.toUpperCase().replace(/\s+/g, ""); if (d.type === "PERCENT" && (d.value < 1 || d.value > 100)) bad("A percentage must be between 1 and 100.", { value: "Between 1 and 100" }); }
  if (key === "categories" && id && d.parentId === id) bad("A category can't be its own parent.", { parentId: "Choose another category" });
  if (key === "posts" && d.status === "PUBLISHED" && !d.publishedAt) d.publishedAt = new Date();
  if (key === "shipping") { const w = d.districts.filter((x: string) => !DISTRICTS.includes(x)); if (w.length) bad(`Unknown district: ${w.join(", ")}`, { districts: `Check the spelling of ${w.join(", ")}` }); }
  return d;
}
const res = (k: string) => RESOURCES[k] ?? bad("Unknown resource.", undefined, 404), many = (k: string) => db[res(k).model]!;
const section = (t: string, c: unknown) => check(fieldSchema((SECTION_TYPES[t] ?? bad("Unknown section type")).fields), c);
async function save(key: SettingKey, value: object) { const now = (await db.setting!.findUnique({ where: { key } }))?.value ?? {}; await rpc("kt_save_setting", { k: key, v: check(SETTINGS[key] as z.ZodType, { ...now, ...value }) }); return {}; }
const TELL: Record<string, string> = { status: "status", tracking: "tracking", message: "message" };
export const A: Record<string, H> = {
  "GET /admin/live": () => rpc("kt_live"), "PATCH /admin/notifications": (b) => rpc("kt_read", { nid: b.id ?? null }),
  "DELETE /admin/notifications": async (b) => { try { const n = await rpc<number>("kt_clear", { nid: b.id ?? null, seen: !!b.read }); window.dispatchEvent(new Event("kt:cleared")); return { n }; } catch (e) { if ((e as { status?: number }).status === 404) bad("One small step first: run 4-clear-notifications.sql in Supabase, SQL Editor."); throw e; } },
  "PATCH /admin/orders/*": async (b, id) => {
    if (b.action === "refund") { if (b.mode === "gateway") await server({ do: "refund", id, amount: b.amount, reason: b.reason, restock: b.restock }); else await rpc("kt_refund", { oid: id, amt: b.amount, why: b.reason, md: "manual", ref: b.reference ?? "", restock: !!b.restock }); nudge({ do: "tell", what: "refund", id }); return {}; }
    await rpc("kt_act", { oid: id, d: b }); if (TELL[b.action]) nudge({ do: "tell", what: TELL[b.action], id }); return {};
  },
  "DELETE /admin/orders/*": (_b, id) => rpc("kt_delete_orders", { ids: [id] }), "DELETE /admin/orders": (b) => rpc("kt_delete_orders", { ids: b.ids }),
  "POST /admin/products": async (b) => ({ id: await rpc("kt_save_product", { pid: null, d: check(productSchema, b) }) }), "PUT /admin/products/*": (b, id) => rpc("kt_save_product", { pid: id, d: check(productSchema, b) }), "PATCH /admin/products/*": (b, id) => rpc("kt_flag_product", { pid: id, d: b }), "DELETE /admin/products/*": (_b, id) => rpc("kt_drop_product", { pid: id }),
  "POST /admin/inventory": (b) => rpc("kt_stock", { d: b }), "PATCH /admin/reviews/*": (b, id) => rpc("kt_moderate", { rid: id, st: b.status }), "DELETE /admin/reviews/*": (_b, id) => rpc("kt_unreview", { rid: id }),
  "POST /admin/r/*": async (b, k) => ({ id: (await many(k).create({ data: rules(k, check(fieldSchema(res(k).fields), b)) })).id }),
  "PUT /admin/r/*": async ({ id, ...b }, k) => { await many(k).update({ where: { id }, data: rules(k, check(fieldSchema(res(k).fields), b), id) }); return {}; },
  "DELETE /admin/r/*": async (b, k) => { if (k === "brands" && (await db.product!.count({ where: { brandId: b.id } }))) bad("Move this brand's products to another brand first."); await many(k).delete({ where: { id: b.id } }); return {}; },
  "PUT /admin/settings": (b) => save(b.key, b.value),
  "POST /admin/homepage": async (b) => { const d = check(z.object({ type: z.string(), label: text(80, "Name"), content: z.record(z.string(), z.unknown()) }), b), last = await db.homepageSection!.findFirst({ orderBy: { sort: "desc" } }); return { id: (await db.homepageSection!.create({ data: { type: d.type, label: d.label, content: section(d.type, d.content), sort: (last?.sort ?? 0) + 1 } })).id }; },
  "POST /admin/homepage/starter": async () => {
    if (await db.homepageSection!.count()) bad("The homepage already has sections.", undefined, 409);
    const have = await db.banner!.count(), r = await sb.from("HomepageSections").insert(starter.sections.map((s, sort) => ({ ...s, sort, enabled: true }))); if (r.error) fail(r.error, r.status);
    if (!have) { const b = await sb.from("Banners").insert(starter.banners); if (b.error) fail(b.error, b.status); } return {};
  },
  "PUT /admin/homepage": async (b) => { const d = check(z.object({ id: idS, label: text(80, "Name"), content: z.record(z.string(), z.unknown()) }), b), s = await db.homepageSection!.findUnique({ where: { id: d.id } }); await db.homepageSection!.update({ where: { id: d.id }, data: { label: d.label, content: section(s.type, d.content) } }); return {}; },
  "PATCH /admin/homepage": async (b) => (b.order ? rpc("kt_order_sections", { ids: b.order }) : (await db.homepageSection!.update({ where: { id: b.id }, data: { enabled: b.enabled } }), {})), "DELETE /admin/homepage": async (b) => { await db.homepageSection!.delete({ where: { id: b.id } }); return {}; },
  "GET /admin/media": async (_b, _i, q) => { const kind = q.get("kind"), hidden = (await getSettingFresh("display")).hiddenPhotos; return { built: kind === "image" ? SITE_PHOTOS.filter((u) => !hidden.includes(u)).map((url) => ({ id: url, url, name: url.slice(8, -5), kind: "image" })) : [], items: await db.mediaAsset!.findMany({ where: { ...(kind && { kind }) }, orderBy: { createdAt: "desc" }, take: 120 }) }; },
  "POST /admin/media": async (f: FormData) => { const files = f.getAll("files").filter((x): x is File => x instanceof File); if (!files.length) bad("Choose a file to upload."); if (files.length > 12) bad("Upload up to 12 files at a time."); const items: any[] = []; for (const x of files) items.push(await upload(x)); return { items }; },
  "DELETE /admin/media": async (b) => { const a = await db.mediaAsset!.findUnique({ where: { id: b.id } }); if (!a) return {}; if (await rpc("kt_used", { u: a.url })) bad("This file is in use. Remove it from the page or product first."); await db.mediaAsset!.delete({ where: { id: a.id } }); await removeStored(a); return {}; },
  "POST /admin/photos": async (b) => { const st = Object.fromEntries(await Promise.all((["brand", "content", "seo", "popup", "display"] as const).map(async (k) => [k, await getSettingFresh(k)]))), places = await rpc<number>("kt_swap", { a: b.from, b: b.to, st }); if (b.hide) { const d = await getSettingFresh("display"); await save("display", { hiddenPhotos: [...new Set([...d.hiddenPhotos, b.from])] }); } return { places }; },
  "DELETE /admin/demo": () => rpc("kt_clear_demo"),
  "PATCH /admin/customers/*": async (b, id) => { if (b.reset) { const u = await db.user!.findUnique({ where: { id } }), r = await guest().auth.resetPasswordForEmail(u.email, { redirectTo: new URL("reset.html", document.baseURI).href }); if (r.error) bad(`The email could not be sent: ${r.error.message}`, undefined, 502); return {}; } return rpc("kt_customer", { cid: id, d: b }); },
  "DELETE /admin/customers/*": (_b, id) => rpc("kt_customer", { cid: id, d: { delete: true } }),
  "POST /admin/security": (b) => rpc("kt_block", { d: b }), "DELETE /admin/security": (b) => rpc("kt_unblock", { bid: b.id }), "PATCH /admin/security": (b) => rpc("kt_signout_staff", { sid: b.session }),
  "POST /admin/push": async (b) => {
    if (b.test) return server({ do: "campaign", ...b });
    const d = check(z.object({ title: text(80, "Title"), body: text(200, "Message"), href: z.preprocess((v) => v || "/", safeUrl), image: z.preprocess((v) => v || null, safeUrl.nullable()) }), b);
    // The server function reaches phones and records the offer. Without it the offer is recorded here, which is what the bell in the shop reads.
    try { return await server({ do: "campaign", ...d }); } catch (e) { const s = (e as { status?: number }).status; if (s !== 0 && s !== 404) throw e; const r = await sb.from("Campaign").insert({ ...d, sent: 0, failed: 0 }); if (r.error) fail(r.error, r.status); return { sent: 0, failed: 0 }; }
  }, "DELETE /admin/push": async (b) => { await db.campaign!.delete({ where: { id: b.id } }); return {}; },
  "POST /admin/staff": async (b) => {
    check(z.object({ name: text(100, "Name"), roleId: z.string().min(1, "Choose a role"), password }), b);
    // The login is made with a throw-away connection, so the person adding staff stays signed in as themselves.
    if (!(await getAdmin())?.permissions.includes("staff.manage")) bad("Your role doesn’t allow this.", undefined, 403);
    const r = await guest().auth.signUp({ email: String(b.email).trim().toLowerCase(), password: b.password, options: { data: { name: b.name } } }); if (r.error && !/already|exists/i.test(`${r.error.code} ${r.error.message}`)) fail(r.error, r.error.status);
    return rpc("kt_save_staff", { d: { ...b, id: undefined } });
  },
  "PUT /admin/staff": (b) => rpc("kt_save_staff", { d: b }), "DELETE /admin/staff": (b) => rpc("kt_drop_staff", { sid: b.id }), "POST /admin/roles": (b) => rpc("kt_save_role", { d: b }), "DELETE /admin/roles": (b) => rpc("kt_drop_role", { rid: b.id }),
  "POST /admin/studio": async (b) => ({ id: await rpc("kt_save_model", { mid: null, d: check(modelSchema, b) }) }), "PUT /admin/studio": ({ id, ...b }) => rpc("kt_save_model", { mid: id, d: check(modelSchema, b) }), "DELETE /admin/studio": (b) => rpc("kt_drop_model", { mid: b.id }),
};
void sb;
