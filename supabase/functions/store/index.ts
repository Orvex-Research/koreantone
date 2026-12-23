// KOREAN TONE server function. It does the four things a browser must never do: talk to payment companies with secret keys,
// send email, send notifications, and report purchases to Meta. Paste it into Supabase > Edge Functions, name it "store",
// and turn "Verify JWT" off, because payment companies call it without a Supabase key. It checks every caller itself.
import { Buffer } from "node:buffer";
import { constants, createHash, createSign, createVerify, privateDecrypt, publicEncrypt, randomBytes } from "node:crypto";
declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void };
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
type Any = any; // rows from the database
const env = (k: string, d = "") => Deno.env.get(k)?.trim() || d;
/** New projects carry their keys as a small JSON list, older ones as two separate values. Both work. */
const keyOf = (list: string, old: string) => { try { const k = JSON.parse(env(list, "{}")); return (k.default ?? Object.values(k)[0] ?? env(old)) as string; } catch { return env(old); } };
const URL_ = env("SUPABASE_URL"), SERVICE = keyOf("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), ANON = keyOf("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), SITE = env("SITE_URL", "http://localhost").replace(/\/+$/, "");
const BACK = `${env("CALLBACK_URL", URL_)}/functions/v1/store`;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" };
class Fail extends Error { constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); } }
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const later = (p: Promise<unknown>) => { const q = p.catch((e) => console.error(e)); try { EdgeRuntime?.waitUntil(q); } catch { /* runs anyway */ } };
const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;
const LABEL: Record<string, string> = { COD: "Cash on Delivery", BKASH: "bKash", NAGAD: "Nagad", SSLCOMMERZ: "Card / Net Banking (SSLCommerz)" };

// ───── database, with the service key ─────
async function db(path: string, method = "GET", body?: unknown, prefer = "return=representation"): Promise<Any> {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { apikey: SERVICE, ...(!SERVICE.startsWith("sb_") && { Authorization: `Bearer ${SERVICE}` }), "Content-Type": "application/json", Prefer: prefer }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(), d = t ? JSON.parse(t) : null;
  if (!r.ok) { let fields; try { fields = JSON.parse(d?.details || "null") ?? undefined; } catch { /* plain text */ } throw new Fail(r.status, d?.message ?? "The database refused the request.", fields); }
  return d;
}
const one = async (path: string) => (await db(path))[0] ?? null;
const rpc = (fn: string, args: object) => db(`rpc/${fn}`, "POST", args);
const setting = async (key: string) => (await one(`Settings?key=eq.${key}&select=value`))?.value ?? {};
const eq = (v: string) => `eq.${encodeURIComponent(v)}`;
const orderBy = (number: string, key: string) => one(`Orders?number=${eq(number)}&accessToken=${eq(key)}&select=*,items:OrderItems(*)`);
/** Asks the database, as the caller, whether their role allows this. */
async function need(req: Request, perm: string) {
  if (!req.headers.get("authorization")) throw new Fail(403, "Please sign in to continue.");
  const r = await fetch(`${URL_}/rest/v1/rpc/kt_can`, { method: "POST", headers: { apikey: ANON, Authorization: req.headers.get("authorization") ?? "", "Content-Type": "application/json" }, body: JSON.stringify({ p: perm }) });
  if (!r.ok || (await r.json()) !== true) throw new Fail(403, "Your role doesn't allow this.");
}
const link = (o: Any) => `${SITE}/order.html?number=${o.number}&key=${o.accessToken}`;

// ───── email, through Resend (Supabase blocks ordinary mail ports) ─────
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
async function mail(to: string, subject: string, lines: string[], button?: { label: string; url: string }) {
  if (!to || !env("RESEND_API_KEY")) return;
  const [brand, site] = await Promise.all([setting("brand"), setting("site")]), name = site.name ?? "Korean Tone", logo = brand.logo && /^https:/.test(brand.logo) ? `<img src="${esc(brand.logo)}" alt="${esc(name)}" height="40" style="display:block;margin:0 0 28px;border:0">` : `<p style="font-family:Georgia,serif;font-size:22px;margin:0 0 28px">${esc(name)}</p>`;
  const html = `<div style="background:#f7f1ec;padding:32px 12px"><div style="max-width:540px;margin:auto;background:#fff;border-radius:18px;padding:36px;font:16px/1.65 Arial,sans-serif;color:#211517">${logo}${lines.map((l) => `<p style="margin:0 0 16px;white-space:pre-line">${esc(l)}</p>`).join("")}${button ? `<p style="margin:28px 0 0"><a href="${esc(button.url)}" style="background:#211517;color:#fff;text-decoration:none;padding:13px 26px;border-radius:99px;display:inline-block">${esc(button.label)}</a></p>` : ""}</div></div>`;
  let error = "";
  try {
    const r = await fetch(env("RESEND_URL", "https://api.resend.com/emails"), { method: "POST", headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: env("MAIL_FROM", `${name} <onboarding@resend.dev>`), to: [to], subject, html, text: [...lines, button ? `${button.label}: ${button.url}` : ""].join("\n\n") }) });
    if (!r.ok) error = `${r.status} ${(await r.text()).slice(0, 300)}`;
  } catch (e) { error = String(e); }
  await db("EmailLog", "POST", { to, subject, status: error ? "FAILED" : "SENT", error: error || null }).catch(() => {});
}

// ───── notifications (Web Push, RFC 8291 and 8292) ─────
const b64 = (b: ArrayBuffer | Uint8Array) => Buffer.from(b as Uint8Array).toString("base64url"), raw = (s: string) => new Uint8Array(Buffer.from(s, "base64url")), bytes = (s: string) => new TextEncoder().encode(s);
const join = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
async function vapid(): Promise<{ publicKey: string; jwk: JsonWebKey }> {
  const row = await one("Secret?key=eq.vapid&select=value");
  if (row) return JSON.parse(row.value);
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  await db("Secret?on_conflict=key", "POST", { key: "vapid", value: JSON.stringify({ publicKey: b64(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) }) }, "resolution=ignore-duplicates");
  return JSON.parse((await one("Secret?key=eq.vapid&select=value")).value);
}
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) { return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt as BufferSource, info: info as BufferSource }, await crypto.subtle.importKey("raw", ikm as BufferSource, "HKDF", false, ["deriveBits"]), n * 8)); }
async function seal(sub: Any, text: string) {
  const own = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair, mine = new Uint8Array(await crypto.subtle.exportKey("raw", own.publicKey)), theirs = raw(sub.p256dh), salt = crypto.getRandomValues(new Uint8Array(16));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", theirs as BufferSource, { name: "ECDH", namedCurve: "P-256" }, false, []) }, own.privateKey, 256));
  const ikm = await hkdf(raw(sub.auth), shared, join(bytes("WebPush: info\0"), theirs, mine), 32), key = await hkdf(salt, ikm, bytes("Content-Encoding: aes128gcm\0"), 16), nonce = await hkdf(salt, ikm, bytes("Content-Encoding: nonce\0"), 12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce as BufferSource }, await crypto.subtle.importKey("raw", key as BufferSource, "AES-GCM", false, ["encrypt"]), join(bytes(text), new Uint8Array([2])) as BufferSource));
  return join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, box);
}
async function push(where: string, msg: { title: string; body: string; href?: string; image?: string | null; tag?: string; ring?: boolean }) {
  let sent = 0, failed = 0;
  const keys = await vapid(), sign = await crypto.subtle.importKey("jwk", keys.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), image = msg.image ? new URL(msg.image, `${SITE}/`).href : undefined, tokens = new Map<string, string>();
  const own = (await setting("brand"))?.icon as string | undefined, icon = own ? new URL(own, `${SITE}/`).href : undefined;
  const text = JSON.stringify({ ...msg, image, icon, href: msg.href ?? "/" });
  for (let from = 0; ; from += 100) {
    const subs = await db(`PushSub?${where}&order=id&limit=100&offset=${from}`), gone: string[] = [];
    for (const o of new Set<string>(subs.map((s: Any) => new URL(s.endpoint).origin))) if (!tokens.has(o)) {
      const head = `${b64(bytes(JSON.stringify({ typ: "JWT", alg: "ES256" })))}.${b64(bytes(JSON.stringify({ aud: o, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE.startsWith("https://") ? SITE : "https://koreantone.com" })))}`;
      tokens.set(o, `vapid t=${head}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, sign, bytes(head)))}, k=${keys.publicKey}`);
    }
    await Promise.all(subs.map(async (s: Any) => {
      try {
        const r = await fetch(s.endpoint, { method: "POST", redirect: "error", headers: { Authorization: tokens.get(new URL(s.endpoint).origin)!, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: msg.ring ? "high" : "normal" }, body: await seal(s, text), signal: AbortSignal.timeout(10_000) });
        await r.body?.cancel(); if (r.ok) sent++; else { failed++; if (r.status === 404 || r.status === 410) gone.push(s.id); }
      } catch (e) { failed++; console.error("push", String(e)); }
    }));
    if (gone.length) { await db(`PushSub?id=in.(${gone.join(",")})`, "DELETE"); from -= gone.length; }
    if (subs.length < 100) return { sent, failed };
  }
}
const pushCustomer = (o: Any, m: { title: string; body: string }) => push(`adminId=is.null&or=(phone.eq.${o.phone}${o.userId ? `,userId.eq.${o.userId}` : ""})`, { ...m, href: link(o), tag: o.number });

// ───── payment companies ─────
type Verified = { ok: true; amount: number; currency: string; tranId: string; gatewayTrx: string; raw: unknown } | { ok: false; reason: string; raw?: unknown };
type Gateway = { ready(): boolean; start(o: Any, p: Any, ip: string): Promise<{ redirect: string; gatewayRef: string }>; check(p: Any): Promise<Verified>; refund?(p: Any, amount: number, reason: string): Promise<string> };
async function call(url: string, init: RequestInit = {}): Promise<Any> { const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }), t = await r.text(); try { return JSON.parse(t); } catch { throw new Error(`Unexpected reply from the payment provider (${r.status})`); } }
const ssl = () => ({ base: env("SSLCZ_BASE_URL", "https://sandbox.sslcommerz.com"), id: env("SSLCZ_STORE_ID"), pass: env("SSLCZ_STORE_PASSWORD") });
/** val_id comes from a browser and proves nothing by itself: SSLCommerz is asked what it stands for. */
async function validateSsl(val: string): Promise<Verified> {
  const e = ssl(), r = await call(`${e.base}/validator/api/validationserverAPI.php?${new URLSearchParams({ val_id: val, store_id: e.id, store_passwd: e.pass, v: "1", format: "json" })}`);
  if (!["VALID", "VALIDATED"].includes(r.status)) return { ok: false, reason: `Validation status ${r.status}`, raw: r };
  if (String(r.risk_level) === "1") return { ok: false, reason: "SSLCommerz flagged this payment as risky", raw: r };
  return { ok: true, amount: Number(r.currency_amount ?? r.amount), currency: r.currency_type ?? r.currency, tranId: r.tran_id, gatewayTrx: r.bank_tran_id, raw: r };
}
const bk = () => ({ base: env("BKASH_BASE_URL", "https://tokenized.sandbox.bka.sh/v1.2.0-beta"), key: env("BKASH_APP_KEY"), secret: env("BKASH_APP_SECRET"), user: env("BKASH_USERNAME"), pass: env("BKASH_PASSWORD") });
let bkToken: { value: string; until: number } | null = null;
async function bkCall(path: string, body: object) {
  const e = bk();
  if (!bkToken || bkToken.until < Date.now()) {
    const r = await call(`${e.base}/tokenized/checkout/token/grant`, { method: "POST", headers: { "Content-Type": "application/json", username: e.user, password: e.pass }, body: JSON.stringify({ app_key: e.key, app_secret: e.secret }) });
    if (!r.id_token) throw new Error(r.statusMessage || "bKash refused the credentials");
    bkToken = { value: r.id_token, until: Date.now() + (Number(r.expires_in ?? 3600) - 120) * 1000 };
  }
  return call(`${e.base}/tokenized/checkout/${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: bkToken.value, "X-APP-Key": e.key }, body: JSON.stringify(body) });
}
async function bkResult(id: string, queryOnly: boolean): Promise<Verified> {
  let r: Any = {};
  if (!queryOnly) try { r = await bkCall("execute", { paymentID: id }); } catch { /* settled by the query below */ }
  if (r.transactionStatus !== "Completed") r = await bkCall("payment/status", { paymentID: id });
  if (r.transactionStatus !== "Completed" || !r.trxID) return { ok: false, reason: r.statusMessage || "bKash did not complete the payment", raw: r };
  return { ok: true, amount: Number(r.amount), currency: r.currency, tranId: r.merchantInvoiceNumber ?? r.merchantInvoice, gatewayTrx: r.trxID, raw: r };
}
const ng = () => ({ base: env("NAGAD_BASE_URL", "https://api.mynagad.com"), id: env("NAGAD_MERCHANT_ID"), number: env("NAGAD_MERCHANT_NUMBER"), pub: env("NAGAD_PG_PUBLIC_KEY"), priv: env("NAGAD_MERCHANT_PRIVATE_KEY") });
const pem = (b: string, k: string) => `-----BEGIN ${k}-----\n${b.replace(/\s/g, "").match(/.{1,64}/g)?.join("\n")}\n-----END ${k}-----`;
const ngLock = (d: object) => publicEncrypt({ key: pem(ng().pub, "PUBLIC KEY"), padding: constants.RSA_PKCS1_PADDING }, Buffer.from(JSON.stringify(d))).toString("base64");
const ngOpen = (s: string) => JSON.parse(privateDecrypt({ key: pem(ng().priv, "PRIVATE KEY"), padding: constants.RSA_PKCS1_PADDING }, Buffer.from(s, "base64")).toString());
const ngSign = (d: object) => createSign("SHA256").update(JSON.stringify(d)).sign(pem(ng().priv, "PRIVATE KEY"), "base64");
const ngHead = (ip: string) => ({ "Content-Type": "application/json", "X-KM-Api-Version": "v-0.2.0", "X-KM-IP-V4": /^\d+(\.\d+){3}$/.test(ip) ? ip : "127.0.0.1", "X-KM-Client-Type": "PC_WEB" });
const GATEWAYS: Record<string, Gateway> = {
  SSLCOMMERZ: {
    ready: () => !!(ssl().id && ssl().pass),
    async start(o, p) {
      const e = ssl(), site = await setting("site");
      const r = await call(`${e.base}/gwprocess/v4/api.php`, { method: "POST", body: new URLSearchParams({ store_id: e.id, store_passwd: e.pass, total_amount: p.amount.toFixed(2), currency: "BDT", tran_id: p.tranId, success_url: `${BACK}/ssl?r=success`, fail_url: `${BACK}/ssl?r=fail`, cancel_url: `${BACK}/ssl?r=cancel`, ipn_url: `${BACK}/ssl-ipn`,
        cus_name: o.customerName, cus_email: o.email || site.email || "customer@example.com", cus_phone: o.phone, cus_add1: o.address, cus_city: o.city, cus_country: "Bangladesh", shipping_method: "Courier", num_of_item: "1", ship_name: o.customerName, ship_add1: o.address, ship_city: o.city, ship_postcode: "1000", ship_country: "Bangladesh", product_name: `Order ${o.number}`, product_category: "Cosmetics", product_profile: "physical-goods" }) });
      if (r.status !== "SUCCESS" || !r.GatewayPageURL) throw new Error(r.failedreason || "SSLCommerz declined the session");
      return { redirect: r.GatewayPageURL, gatewayRef: r.sessionkey };
    },
    async check(p) { const e = ssl(), r = await call(`${e.base}/validator/api/merchantTransIDvalidationAPI.php?${new URLSearchParams({ tran_id: p.tranId, store_id: e.id, store_passwd: e.pass, v: "1", format: "json" })}`), hit = (r.element ?? []).find((x: Any) => ["VALID", "VALIDATED"].includes(x.status)); return hit ? validateSsl(hit.val_id) : { ok: false, reason: "No completed payment found" }; },
    async refund(p, amount, reason) {
      const e = ssl(), r = await call(`${e.base}/validator/api/merchantTransIDvalidationAPI.php?${new URLSearchParams({ bank_tran_id: p.gatewayTrx, refund_amount: amount.toFixed(2), refund_remarks: reason.slice(0, 250), refe_id: p.tranId, store_id: e.id, store_passwd: e.pass, v: "1", format: "json", refund_trans_id: `R${Date.now()}` })}`);
      if (r.APIConnect !== "DONE" || !["success", "processing"].includes(r.status)) throw new Error(r.errorReason || "SSLCommerz refused the refund");
      return String(r.refund_ref_id);
    },
  },
  BKASH: {
    ready: () => { const e = bk(); return !!(e.key && e.secret && e.user && e.pass); },
    async start(o, p) {
      const r = await bkCall("create", { mode: "0011", payerReference: o.phone, callbackURL: `${BACK}/bkash`, amount: p.amount.toFixed(2), currency: "BDT", intent: "sale", merchantInvoiceNumber: p.tranId });
      if (r.statusCode !== "0000" || !r.bkashURL) throw new Error(r.statusMessage || "bKash declined the payment request");
      return { redirect: r.bkashURL, gatewayRef: r.paymentID };
    },
    check: (p) => bkResult(p.gatewayRef, true),
    async refund(p, amount, reason) {
      const r = await bkCall("payment/refund", { paymentID: p.gatewayRef, amount: amount.toFixed(2), trxID: p.gatewayTrx, sku: "order", reason: reason.slice(0, 250) });
      if ((r.statusCode && r.statusCode !== "0000") || !r.refundTrxID) throw new Error(r.statusMessage || r.errorMessage || "bKash refused the refund");
      return r.refundTrxID;
    },
  },
  NAGAD: {
    ready: () => { const e = ng(); return !!(e.id && e.pub && e.priv); },
    async start(_o, p, ip) {
      const e = ng(), datetime = new Date(Date.now() + 6 * 3600_000).toISOString().replace(/\D/g, "").slice(0, 14), init = { merchantId: e.id, datetime, orderId: p.tranId, challenge: randomBytes(20).toString("hex") };
      const a = await call(`${e.base}/api/dfs/check-out/initialize/${e.id}/${p.tranId}`, { method: "POST", headers: ngHead(ip), body: JSON.stringify({ accountNumber: e.number || undefined, dateTime: datetime, sensitiveData: ngLock(init), signature: ngSign(init) }) });
      if (!a.sensitiveData || !a.signature) throw new Error(a.message || "Nagad declined the payment request");
      const plain = ngOpen(a.sensitiveData);
      if (!createVerify("SHA256").update(JSON.stringify(plain)).verify(pem(e.pub, "PUBLIC KEY"), a.signature, "base64")) throw new Error("Nagad's reply failed signature verification");
      const data = { merchantId: e.id, orderId: p.tranId, currencyCode: "050", amount: p.amount.toFixed(2), challenge: plain.challenge };
      const b = await call(`${e.base}/api/dfs/check-out/complete/${plain.paymentReferenceId}`, { method: "POST", headers: ngHead(ip), body: JSON.stringify({ sensitiveData: ngLock(data), signature: ngSign(data), merchantCallbackURL: `${BACK}/nagad` }) });
      if (b.status !== "Success" || !b.callBackUrl) throw new Error(b.message || "Nagad declined the payment request");
      return { redirect: b.callBackUrl, gatewayRef: plain.paymentReferenceId };
    },
    async check(p) {
      const r = await call(`${ng().base}/api/dfs/verify/payment/${encodeURIComponent(p.gatewayRef)}`, { headers: ngHead("127.0.0.1") });
      if (r.status !== "Success" || r.merchantId !== ng().id) return { ok: false, reason: `Nagad status ${r.status}`, raw: r };
      return { ok: true, amount: Number(r.amount), currency: "BDT", tranId: r.orderId, gatewayTrx: r.issuerPaymentRefNo, raw: r };
    },
  },
};
async function pay(o: Any, ip: string) {
  if (o.paymentMethod === "COD") throw new Fail(400, "This order is paid on delivery.");
  if (o.status !== "PENDING" || o.paymentStatus === "PAID") throw new Fail(409, "This order can no longer be paid online.");
  if (o.expiresAt && new Date(o.expiresAt) < new Date()) throw new Fail(409, "The payment window for this order has closed. Please order again.");
  const g = GATEWAYS[o.paymentMethod]!;
  if (!g.ready()) throw new Fail(503, "This payment method isn't available right now.");
  const [p] = await db("Payments", "POST", { orderId: o.id, provider: o.paymentMethod, amount: o.total, tranId: `${o.number.replace("-", "")}${randomBytes(3).toString("hex").toUpperCase()}` });
  try { const { redirect, gatewayRef } = await g.start(o, p, ip); await db(`Payments?id=eq.${p.id}`, "PATCH", { gatewayRef }); return redirect; }
  catch (e) { console.error("Payment start failed", o.number, String(e)); await db(`Payments?id=eq.${p.id}`, "PATCH", { status: "FAILED" }); throw new Fail(502, "We couldn't reach the payment provider. Your order is saved, so you can try again."); }
}
/** The only way an online order becomes paid: with an answer fetched from the provider, checked again inside the database. */
async function settle(tran: string, provider: string, v: Verified) {
  const r = await rpc("kt_settle", { tran, prov: provider, v });
  if (r?.won) later(announce(await one(`Orders?id=eq.${r.id}&select=*,items:OrderItems(*)`)));
  return r;
}
async function announce(o: Any) {
  // Only the first caller gets a row back, so nobody is told twice.
  if (!o || !(await db(`Orders?id=eq.${o.id}&announced=is.false`, "PATCH", { announced: true })).length) return;
  const site = await setting("site"), lines = o.items.map((i: Any) => `${i.quantity} × ${i.name} (${i.variantName}): ${taka(i.unitPrice * i.quantity)}`).join("\n");
  await Promise.all([
    push("adminId=not.is.null", { title: `New order ${o.number}`, body: `${o.customerName}, ${taka(o.total)}, ${LABEL[o.paymentMethod]}`, href: `${SITE}/admin.html?p=/orders/${o.id}`, ring: true }),
    mail(o.email, `Your ${site.name ?? "Korean Tone"} order ${o.number}`, [`Dear ${o.customerName},`, `Thank you. We've received your order ${o.number}.`, lines, `Delivery: ${taka(o.shipping)}\n${o.discount ? `Discount: −${taka(o.discount)}\n` : ""}Total: ${taka(o.total)} (${o.paymentStatus === "PAID" ? "paid" : LABEL[o.paymentMethod]})`], { label: "View your order", url: link(o) }),
    mail(site.orderEmail ?? "", `New order ${o.number}`, [`${o.customerName}, ${o.phone}`, lines, `Total: ${taka(o.total)}`], { label: "Open order", url: `${SITE}/admin.html?p=/orders/${o.id}` }),
    meta(o),
  ]);
}
/** Meta's Conversions API. The browser sends the same event with the same id, so Meta keeps one. */
async function meta(o: Any) {
  const { metaPixelId, metaTestCode } = await setting("tracking");
  if (!env("META_CAPI_TOKEN") || !metaPixelId) return;
  const h = (s: string) => createHash("sha256").update(s.trim().toLowerCase()).digest("hex"), [first, ...rest] = o.customerName.trim().split(/\s+/);
  const r = await fetch(`${env("META_GRAPH_URL", "https://graph.facebook.com/v23.0")}/${metaPixelId}/events`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${env("META_CAPI_TOKEN")}` }, body: JSON.stringify({ data: [{ event_name: "Purchase", event_time: Math.floor(+new Date(o.createdAt) / 1000), event_id: `purchase-${o.number}`, action_source: "website", event_source_url: `${SITE}/checkout.html`,
    user_data: { ...(o.email && { em: [h(o.email)] }), ph: [h(`88${o.phone}`)], fn: [h(first)], ...(rest.length && { ln: [h(rest.join(" "))] }), ct: [h(o.city.replace(/\s/g, ""))], country: [h("bd")] }, custom_data: { currency: "BDT", value: o.total, order_id: o.number, content_type: "product", contents: o.items.map((i: Any) => ({ id: i.sku, quantity: i.quantity, item_price: i.unitPrice })) } }], ...(metaTestCode && { test_event_code: metaTestCode }) }) });
  if (!r.ok) console.error("Meta refused the event", r.status, await r.text()); else await r.body?.cancel();
}
/** Before unpaid orders are cancelled, each provider is asked whether the money arrived after all. */
async function sweep() {
  const open = await db(`Payments?status=eq.INITIATED&gatewayRef=not.is.null&createdAt=gt.${new Date(Date.now() - 3 * 3600_000).toISOString()}&select=*,order:Orders!inner(status,expiresAt)&order.status=eq.PENDING&order.expiresAt=lt.${new Date().toISOString()}&limit=30`);
  for (const p of open) try { const v = await GATEWAYS[p.provider]!.check(p); if (v.ok) await settle(p.tranId, p.provider, v); } catch (e) { console.error("Reconciliation failed", p.tranId, String(e)); }
}

const STATUS: Record<string, string> = { CONFIRMED: "Your order is confirmed and will be prepared shortly.", PROCESSING: "We're preparing your parcel.", DELIVERED: "Your parcel has been delivered. We hope you love it.", CANCELLED: "Your order has been cancelled. If you already paid, we'll be in touch about your refund." };
const DO: Record<string, (d: Any, req: Request, ip: string) => Promise<unknown>> = {
  async pay(d, _r, ip) { const o = await orderBy(String(d.number), String(d.key)); if (!o) throw new Fail(404, "Order not found."); await rpc("kt_rate", { k: `pay:${o.number}`, max: 10, secs: 900 }); return { redirect: await pay(o, ip) }; },
  async announce(d) { const o = await orderBy(String(d.number), String(d.key)); if (o?.paymentMethod === "COD") later(announce(o)); return {}; },
  async sweep(_d, req) { await need(req, "orders.view"); later(Promise.all([sweep(), vapid()])); return {}; },
  /** Which services have their keys. Remembered, so the checkout only offers what works. */
  async status(_d, req) { await need(req, "settings.manage"); const g = Object.fromEntries(Object.entries(GATEWAYS).map(([k, x]) => [k, x.ready()])); await db("Settings?on_conflict=key", "POST", { key: "gateways", value: g }, "resolution=merge-duplicates"); await vapid(); return { gateways: g, sandbox: { SSLCOMMERZ: /sandbox/.test(ssl().base), BKASH: /sandbox/.test(bk().base), NAGAD: /sandbox/.test(ng().base) }, mail: !!env("RESEND_API_KEY"), meta: !!env("META_CAPI_TOKEN"), site: SITE }; },
  /** Tells the customer what just changed on their order. */
  async tell(d, req) {
    await need(req, "orders.manage"); const o = await one(`Orders?id=${eq(String(d.id))}`); if (!o) return {};
    let title = "", body = "", subject = "", lines: string[] = [];
    if (d.what === "status") { const al = await setting("alerts"), k = `${o.status[0]}${o.status.slice(1).toLowerCase()}`; if (al[`on${k}`] === false) return {}; body = al[`text${k}`] ? `${al[`text${k}`]}${o.status === "SHIPPED" && o.trackingNumber ? `. ${o.courier}: ${o.trackingNumber}` : ""}` : o.status === "SHIPPED" ? `Your parcel is on its way${o.trackingNumber ? ` with ${o.courier}. Tracking number: ${o.trackingNumber}` : ""}.` : STATUS[o.status] ?? ""; title = subject = `${o.number}: ${o.status === "SHIPPED" ? "transferred" : o.status.toLowerCase()}`; lines = [`Dear ${o.customerName},`, body]; }
    if (d.what === "tracking" && o.trackingNumber) { body = `${o.courier}: ${o.trackingNumber}`; title = `Tracking for ${o.number}`; if (o.status === "SHIPPED") { subject = `Tracking for order ${o.number}`; lines = [body, o.trackingUrl ?? ""].filter(Boolean); } }
    if (d.what === "message") { const e = await one(`OrderEvent?orderId=eq.${o.id}&note=is.true&order=createdAt.desc&limit=1`); body = e?.message ?? ""; title = `Message about order ${o.number}`; subject = `A message about your order ${o.number}`; lines = [`Dear ${o.customerName},`, body]; }
    if (d.what === "refund") { const e = await one(`Refund?orderId=eq.${o.id}&order=createdAt.desc&limit=1`); if (e) { body = `We've refunded ${taka(e.amount)}.`; title = subject = `Refund for order ${o.number}`; lines = [`We've refunded ${taka(e.amount)} for your order ${o.number}.`, `Reference: ${e.reference}`]; } }
    if (body) later(Promise.all([pushCustomer(o, { title, body }), lines.length ? mail(o.email, subject, lines, { label: "View your order", url: link(o) }) : null]));
    return {};
  },
  async campaign(d, req) {
    await need(req, "marketing.manage"); const t = (k: string, n: number) => { const v = String(d[k] ?? "").trim(); if (!v || v.length > n) throw new Fail(422, "Please check the highlighted fields.", { [k]: v ? `Keep this under ${n} characters` : "This is required" }); return v; };
    const href = String(d.href || "/"), image = d.image ? String(d.image) : null; if (!/^(\/(?![/\\])|https:\/\/)/.test(href)) throw new Fail(422, "Please check the highlighted fields.", { href: "Use a path like /shop or an https:// link" });
    const m = { title: t("title", 80), body: t("body", 200), href, image };
    if (d.test) { const me = JSON.parse(Buffer.from((req.headers.get("authorization") ?? "").split(".")[1] ?? "", "base64url").toString()).sub, r = await push(`adminId=eq.${me}`, m); if (!r.sent) throw new Fail(409, "Turn on alerts on this device first, then send the test again."); return r; }
    await rpc("kt_rate", { k: "campaign", max: 10, secs: 3600 }); const r = await push("adminId=is.null&offers=is.true", m); await db("Campaign", "POST", { ...m, ...r }); return r;
  },
  async refund(d, req) {
    await need(req, "orders.manage"); await need(req, "orders.refund");
    const p = await one(`Payments?orderId=${eq(String(d.id))}&status=eq.SUCCEEDED&provider=neq.COD&order=verifiedAt.desc&limit=1`), g = p && GATEWAYS[p.provider];
    if (!g?.refund) throw new Fail(400, "This payment method has no refund API. Send the money yourself and record it as manual.");
    // Reserved in the database first, so a double click can't send the money twice.
    const rid = await rpc("kt_refund", { oid: d.id, amt: d.amount, why: d.reason, md: "gateway", ref: "in progress", restock: false });
    let ref; try { ref = await g.refund(p, d.amount, String(d.reason)); } catch (e) { await db(`Refund?id=eq.${rid}`, "DELETE"); throw new Fail(502, `The provider refused the refund: ${e instanceof Error ? e.message : "unknown error"}`); }
    await rpc("kt_refunded", { rid, ref, restock: !!d.restock, who: "Staff" }); return {};
  },
};
const back = (o: Any) => new Response(null, { status: 303, headers: { Location: o ? link({ number: o.number, accessToken: o.key ?? o.accessToken }) : `${SITE}/track.html` } });
/** A browser saying "failed" can end an open attempt, never undo a verified one. */
async function abandon(where: string, status: string) { const p = await one(`Payments?${where}&select=*,order:Orders(number,accessToken)`); if (p) await db(`Payments?id=eq.${p.id}&status=eq.INITIATED`, "PATCH", { status }); return p?.order ?? null; }
async function callback(path: string, req: Request, u: URL): Promise<Response> {
  if (path === "ssl" || path === "ssl-ipn") {
    const f = await req.formData(), tran = String(f.get("tran_id") ?? "-"), val = String(f.get("val_id") ?? ""), r = u.searchParams.get("r");
    if (path === "ssl-ipn") { if (val) await settle(tran, "SSLCOMMERZ", await validateSsl(val)); return json({ received: true }); }
    if (r === "success" && val) try { return back(await settle(tran, "SSLCOMMERZ", await validateSsl(val))); } catch (e) { console.error("SSLCommerz unreachable; its own message will settle this", String(e)); }
    if (r === "success") return back((await one(`Payments?tranId=${eq(tran)}&select=order:Orders(number,accessToken)`))?.order);
    return back(await abandon(`tranId=${eq(tran)}`, r === "cancel" ? "CANCELLED" : "FAILED"));
  }
  const bkash = path === "bkash", ref = u.searchParams.get(bkash ? "paymentID" : "payment_ref_id") ?? "-", st = u.searchParams.get("status"), name = bkash ? "BKASH" : "NAGAD";
  const p = await one(`Payments?gatewayRef=${eq(ref)}&provider=eq.${name}&select=*,order:Orders(number,accessToken)`);
  if (!p) return back(null);
  if (st !== (bkash ? "success" : "Success")) return back(await abandon(`id=eq.${p.id}`, st === "cancel" || st === "Aborted" ? "CANCELLED" : "FAILED"));
  if (p.status === "SUCCEEDED") return back(p.order);
  try { return back(await settle(p.tranId, name, bkash ? await bkResult(ref, false) : await GATEWAYS.NAGAD!.check(p))); } catch (e) { console.error(name, p.tranId, String(e)); return back(p.order); }
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const u = new URL(req.url), path = u.pathname.split("/").filter(Boolean).pop() ?? "", ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  try {
    if (["ssl", "ssl-ipn", "bkash", "nagad"].includes(path)) return await callback(path, req, u);
    const d = await req.json().catch(() => ({})), f = Object.hasOwn(DO, d.do) ? DO[d.do] : null;
    if (!f) throw new Fail(404, "Unknown action.");
    return json((await f(d, req, ip)) ?? {});
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message, fields: e.fields }, e.status);
    console.error(e); return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
