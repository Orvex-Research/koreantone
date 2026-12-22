import { z } from "zod";
import type { Field } from "./fields";
import { ApiError } from "./client";
import { fail, guest, LINK_ERROR, rpc, sb, server } from "./sb";
import { forget, getAdmin, hello } from "./auth";
import { boot, renew } from "./boot";
import { db } from "./db";
import { addressSchema, checkoutSchema, email, password, phone, text } from "./validators";

/** The forms still speak to short addresses such as /api/checkout. This file is where each of them reaches Supabase. */
type H = (b: any, id: string, q: URLSearchParams) => Promise<unknown>;
const bad = (m: string, f?: Record<string, string>, s = 400): never => { throw new ApiError(m, s, f); };
function check<S extends z.ZodType>(s: S, v: unknown): z.infer<S> { const r = s.safeParse(v ?? {}); if (r.success) return r.data; const f: Record<string, string> = {}; for (const i of r.error.issues) f[i.path.join(".")] ??= i.message; return bad("Please check the highlighted fields.", f, 422); }
const admin = () => import("./admin-api");
/** Tells the server function about something that already happened. Without the function installed the shop simply works without emails and alerts. */
export const nudge = (b: { do: string } & Record<string, unknown>) => void server(b).catch((e) => console.info("Server function:", e.message));
const link = (d: { number: string; key: string }) => `/order/${d.number}?key=${d.key}`;
const authFail = (e: { message: string; code?: string; status?: number }): never => {
  if (e.code === "invalid_credentials") return bad("That email and password don't match.", undefined, 401);
  if (e.code === "email_not_confirmed") return bad("Please open the link in the email we sent you first.", undefined, 403);
  if (e.code === "user_already_exists" || e.code === "email_exists") return bad("An account with this email already exists.", { email: "Already registered. Sign in instead?" }, 409);
  if (e.code === "weak_password") return bad("Please choose a stronger password.", { password: "Choose a stronger one" }, 422);
  if (e.code === "same_password") return bad("Choose a password you haven’t used here before.", { password: "Same as the old one" }, 422);
  if (/rate_limit/.test(e.code ?? "") || e.status === 429) return bad("Too many attempts. Please wait a few minutes and try again.", undefined, 429);
  return fail(e, e.status);
};
async function signIn(b: unknown, who: "CUSTOMER" | "ADMIN") {
  const d = check(z.object({ email, password: z.string().min(1, "Enter your password").max(200) }), b), r = await sb.auth.signInWithPassword(d);
  if (r.error) { if (r.error.code === "invalid_credentials") await rpc("kt_failed", { mail: d.email, who }).catch(() => {}); authFail(r.error); }
  forget(); return d.email;
}
async function newPassword(pw: string) { const r = await sb.auth.updateUser({ password: pw }); if (r.error) authFail(r.error); await sb.auth.signOut({ scope: "others" }); }
async function changePassword(b: unknown, mail: string) { const d = check(z.object({ current: z.string().max(200), password }), b), once = guest(), r = await once.auth.signInWithPassword({ email: mail, password: d.current }); if (r.error) bad("Your current password isn't right.", { current: "Doesn't match" }); await newPassword(d.password); return {}; }
async function askReset(b: unknown, page: string) { const d = check(z.object({ email }), b), r = await sb.auth.resetPasswordForEmail(d.email, { redirectTo: new URL(page, document.baseURI).href }); if (r.error && r.error.status === 429) authFail(r.error); return {}; }
async function finishReset(b: any) { const d = check(z.object({ password }), b); if (!(await sb.auth.getSession()).data.session) bad(LINK_ERROR ?? "This link has expired or was already used. Please request a new one."); await newPassword(d.password); await sb.auth.signOut(); forget(); return {}; }

const S: Record<string, H> = {
  "POST /cart/quote": (b) => rpc("kt_quote", { lines: b.lines, coupon: b.coupon ?? null, district: b.district ?? null }),
  "POST /checkout": async (b) => {
    const d = check(checkoutSchema, b), o = await rpc<{ number: string; key: string; method: string }>("kt_order", { d });
    if (o.method === "COD") { nudge({ do: "announce", number: o.number, key: o.key }); return { redirect: link(o), placed: true }; }
    // The order exists and holds stock. If the provider can't be reached, the shopper can try again from the order page.
    try { return { redirect: (await server<{ redirect: string }>({ do: "pay", number: o.number, key: o.key })).redirect, placed: false }; } catch { return { redirect: link(o), placed: false }; }
  },
  "POST /orders/*/pay": (b, n) => server({ do: "pay", number: n, key: b.key }),
  "POST /orders/track": async (b) => { const r = await rpc("kt_track", { num: b.number ?? "", tel: b.phone ?? "" }); return r.key ? { redirect: link(r) } : r; },
  "GET /products": async (_b, _i, q) => { const c = await import("./catalog"), ids = q.get("ids"); return ids !== null ? { items: await c.getProductsByIds(ids.split(",").filter(Boolean).slice(0, 60).sort()) } : c.searchProducts({ q: q.get("q")?.slice(0, 80) ?? "" }, 6); },
  "GET /products/*": async (_b, slug) => (await (await import("./catalog")).getProduct(slug)) ?? bad("Product not found.", undefined, 404),
  "GET /auth/me": () => hello(true),
  "POST /auth/login": async (b) => { await signIn(b, "CUSTOMER"); const h = await rpc("kt_hello", { d: { join: true } }); if (!h.user) { await sb.auth.signOut({ scope: "local" }); bad("This account has been disabled. Please contact us.", undefined, 403); } return {}; },
  "POST /auth/register": async (b) => {
    const d = check(z.object({ name: text(100, "Name"), email, password, phone: z.union([z.literal(""), phone]).optional() }), b);
    const r = await sb.auth.signUp({ email: d.email, password: d.password, options: { data: { name: d.name, phone: d.phone ?? "" }, emailRedirectTo: new URL("account.html", document.baseURI).href } }); if (r.error) authFail(r.error);
    if (r.data.user && !r.data.user.identities?.length) bad("An account with this email already exists.", { email: "Already registered. Sign in instead?" }, 409);
    if (!r.data.session) bad("Almost done. Open the link we just sent to your email, then sign in.", undefined, 202);
    forget(); const h = await rpc("kt_hello", { d: { join: true } }); if (!h.user) { await sb.auth.signOut({ scope: "local" }); bad("This account can't be created. Please contact us.", undefined, 403); } return {};
  },
  "POST /auth/logout": async () => { await sb.auth.signOut({ scope: "local" }); forget(); return {}; },
  "POST /auth/forgot": (b) => askReset(b, "reset.html"), "POST /auth/reset": finishReset,
  "POST /reviews": (b) => rpc("kt_review", { d: b }), "PATCH /reviews/*": (b, id) => rpc("kt_review", { d: { ...b, id } }), "DELETE /reviews/*": (_b, id) => rpc("kt_unreview", { rid: id }),
  "PATCH /account/profile": async (b) => { await rpc("kt_profile", { d: b }); forget(); return {}; },
  "PUT /account/profile": async (b) => changePassword(b, (await hello()).user?.email ?? ""),
  "POST /account/addresses": async (b) => {
    const d = check(addressSchema, b), userId = (await hello()).user!.id, n = await db.address!.count({ where: { userId } }); if (n >= 20) bad("You can save up to 20 addresses.");
    if (d.isDefault) await sb.from("Addresses").update({ isDefault: false }).eq("userId", userId); return db.address!.create({ data: { ...d, userId, isDefault: d.isDefault || n === 0 } });
  },
  "PATCH /account/addresses/*": async (b, id) => { const d = check(addressSchema, b); if (d.isDefault) await sb.from("Addresses").update({ isDefault: false }).eq("userId", (await hello()).user!.id); return db.address!.update({ where: { id }, data: d }); },
  "DELETE /account/addresses/*": (_b, id) => db.address!.delete({ where: { id } }),
  "POST /wishlist": async (b) => { const userId = (await hello()).user!.id, live = await db.product!.findMany({ where: { id: { in: b.add } }, select: { id: true } }), r = await sb.from("Wishlists").upsert(live.map((p) => ({ userId, productId: p.id })), { ignoreDuplicates: true }); if (r.error) fail(r.error, r.status); return {}; },
  "DELETE /wishlist": async (b) => { const r = await sb.from("Wishlists").delete().eq("userId", (await hello()).user!.id).eq("productId", b.id); if (r.error) fail(r.error, r.status); return {}; },
  "POST /contact": (b) => rpc("kt_contact", { d: b }), "POST /newsletter": (b) => rpc("kt_news", { mail: b.email ?? "" }),
  "POST /locate": async (b) => (await import("./places")).reverse(b.lat, b.lng),
  "GET /push": async () => { const key = await rpc<string | null>("kt_pushkey"); return key ? { key } : bad("Notifications aren’t set up yet.", undefined, 503); },
  "POST /push": (b) => rpc("kt_push", { d: b }), "DELETE /push": (b) => rpc("kt_unpush", { e: b.endpoint }),
  "POST /admin/auth": async (b) => { await signIn(b, "ADMIN"); if (!(await getAdmin())) { await sb.auth.signOut({ scope: "local" }); forget(); bad("That email and password don't match.", undefined, 401); } return {}; },
  "DELETE /admin/auth": async () => { await sb.auth.signOut({ scope: "local" }); forget(); return {}; },
  "PUT /admin/auth": async (b) => changePassword(b, (await getAdmin())?.email ?? ""),
  "POST /admin/reset": (b) => askReset(b, "admin.html?p=/login"), "PUT /admin/reset": finishReset,
};
export async function api<T = any>(url: string, method = "GET", body?: unknown): Promise<T> {
  const u = new URL(url, "http://x"), path = u.pathname.replace(/^\/api/, ""), p = path.split("/").slice(1).map(decodeURIComponent);
  const table = p[0] === "admin" && !S[`${method} ${path}`] ? (await admin()).A : S;
  let f = table[`${method} ${path}`], id = "";
  if (!f) for (const k of Object.keys(table)) { const [m, w] = k.split(" ") as [string, string], s = w.split("/").slice(1); if (m === method && s.length === p.length && s.every((x, i) => x === "*" || x === p[i])) { f = table[k]; id = p[s.indexOf("*")]!; break; } }
  if (!f) throw new ApiError("Something went wrong. Please try again.", 404);
  const r = (await f(body as any, id, u.searchParams)) ?? {};
  if (p[0] === "admin" && method !== "GET") await renew().catch(() => {});
  return r as T;
}
export { check, bad, type Field, boot };
