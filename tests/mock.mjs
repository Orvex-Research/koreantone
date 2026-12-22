/**
 * Stand-ins for the outside world, used only by the tests: SSLCommerz, bKash, Nagad, Meta and an SMTP server.
 * They speak the documented request and reply shapes, including Nagad's RSA encryption and signatures.
 */
import http from "node:http";
import net from "node:net";
import crypto from "node:crypto";

const pair = () => crypto.generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
const strip = (p) => p.replace(/-----[^-]+-----|\s/g, "");
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const file = new URL("./.keys.json", import.meta.url), kept = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { merchant: pair(), pg: pair() }; writeFileSync(file, JSON.stringify(kept));
const { merchant, pg } = kept;
const PAD = crypto.constants.RSA_PKCS1_PADDING;

export const state = { ssl: new Map(), bkash: new Map(), nagad: new Map(), meta: [], mails: [], refunds: [], pushes: [], geo: 0, down: false };
export const env = (port, smtp) => ({
  SSLCZ_BASE_URL: `http://127.0.0.1:${port}/ssl`, SSLCZ_STORE_ID: "teststore", SSLCZ_STORE_PASSWORD: "testpass",
  BKASH_BASE_URL: `http://127.0.0.1:${port}/bkash`, BKASH_APP_KEY: "k", BKASH_APP_SECRET: "s", BKASH_USERNAME: "u", BKASH_PASSWORD: "p",
  NAGAD_BASE_URL: `http://127.0.0.1:${port}/nagad`, NAGAD_MERCHANT_ID: "683002007104225", NAGAD_PG_PUBLIC_KEY: strip(pg.publicKey), NAGAD_MERCHANT_PRIVATE_KEY: strip(merchant.privateKey),
  META_GRAPH_URL: `http://127.0.0.1:${port}/graph`, META_CAPI_TOKEN: "capi-test-token", SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp), GEOCODE_URL: `http://127.0.0.1:${port}/geo`, PUSH_TEST_ORIGIN: `http://127.0.0.1:${port}`, SMTP_USER: "", RESEND_API_KEY: "test", RESEND_URL: `http://127.0.0.1:${port}/mail`, MAIL_FROM: "Korean Tone <hello@koreantone.com>",
});

export function startMocks(port, smtp) {
  const web = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString(), u = new URL(req.url, `http://127.0.0.1:${port}`), q = u.searchParams, p = u.pathname;
    const send = (o, s = 200) => { res.writeHead(s, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }); res.end(JSON.stringify(o)); };
    const json = () => JSON.parse(raw || "{}");
    if (state.down) return send({ error: "down" }, 503) ;
    // Map service and push service
    if (p === "/geo") { state.geo++; return +q.get("lat") > 24 ? send({ error: "Unable to geocode" }) : send({ address: { house_number: "12", road: "Road 27", suburb: "Dhanmondi", city: "Dhaka", state_district: "Dhaka District", country: "Bangladesh" } }); }
    if (p.startsWith("/push/")) { state.pushes.push({ to: p.slice(6), auth: req.headers.authorization, enc: req.headers["content-encoding"], size: raw.length }); return send({}, p === "/push/gone" ? 410 : 201); }
    if (p === "/mail") { const d = json(); state.mails.push({ to: d.to, text: `${d.subject}\n${d.text}`, raw: d.html }); return send({ id: "m1" }); }
    // SSLCommerz
    if (p === "/ssl/gwprocess/v4/api.php") {
      const f = new URLSearchParams(raw);
      if (f.get("store_passwd") !== "testpass") return send({ status: "FAILED", failedreason: "Store Credential Error" });
      state.ssl.set(f.get("tran_id"), { amount: f.get("total_amount"), currency: f.get("currency"), form: Object.fromEntries(f), paid: null });
      return send({ status: "SUCCESS", sessionkey: `S${f.get("tran_id")}`, GatewayPageURL: `http://127.0.0.1:${port}/pay/ssl?tran_id=${f.get("tran_id")}` });
    }
    if (p === "/ssl/validator/api/validationserverAPI.php") {
      const hit = [...state.ssl].find(([, v]) => v.paid?.val === q.get("val_id"));
      if (!hit || q.get("store_passwd") !== "testpass") return send({ status: "INVALID_TRANSACTION" });
      const [t, v] = hit;
      return send({ status: v.paid.seen++ ? "VALIDATED" : "VALID", tran_id: t, val_id: v.paid.val, amount: v.paid.amount, currency: "BDT", currency_type: v.paid.currency, currency_amount: v.paid.amount, bank_tran_id: `BT${t}`, risk_level: v.paid.risk ?? "0" });
    }
    if (p === "/ssl/validator/api/merchantTransIDvalidationAPI.php") {
      if (q.get("bank_tran_id")) { state.refunds.push({ gw: "ssl", amount: q.get("refund_amount"), trx: q.get("bank_tran_id") }); return send({ APIConnect: "DONE", status: "success", refund_ref_id: `RF${state.refunds.length}` }); }
      const v = state.ssl.get(q.get("tran_id"));
      return send({ APIConnect: "DONE", element: v?.paid ? [{ status: "VALID", val_id: v.paid.val }] : [] });
    }
    // bKash
    if (p === "/bkash/tokenized/checkout/token/grant") return json().app_secret === "s" && req.headers.username === "u" ? send({ statusCode: "0000", id_token: "tok", expires_in: 3600 }) : send({ statusCode: "2001", statusMessage: "Invalid App Key" });
    if (p.startsWith("/bkash/")) {
      if (req.headers.authorization !== "tok") return send({ statusCode: "2001", statusMessage: "Unauthorised" }, 401);
      const d = json();
      if (p.endsWith("/create")) { const id = `TR${crypto.randomBytes(8).toString("hex")}`; state.bkash.set(id, { ...d, state: "Initiated" }); return send({ statusCode: "0000", paymentID: id, bkashURL: `http://127.0.0.1:${port}/pay/bkash?paymentID=${id}` }); }
      const v = state.bkash.get(d.paymentID);
      if (p.endsWith("/refund")) { state.refunds.push({ gw: "bkash", amount: d.amount, trx: d.trxID }); return send({ statusCode: "0000", refundTrxID: `BR${state.refunds.length}` }); }
      if (!v) return send({ statusCode: "2023", statusMessage: "Invalid payment ID" });
      const view = () => ({ statusCode: "0000", paymentID: d.paymentID, trxID: v.trx, transactionStatus: v.state, amount: v.forceAmount ?? v.amount, currency: "BDT", merchantInvoiceNumber: v.merchantInvoiceNumber });
      if (p.endsWith("/execute")) {
        if (v.state === "Completed") return send({ statusCode: "2062", statusMessage: "The payment has already been completed" });
        if (v.state !== "Approved") return send({ statusCode: "2056", statusMessage: "Invalid Payment State" });
        v.state = "Completed"; v.trx = `BK${crypto.randomBytes(4).toString("hex")}`; return send(view());
      }
      if (p.endsWith("/payment/status")) return send(view());
    }
    // Nagad
    if (p.startsWith("/nagad/api/dfs/")) {
      const d = raw ? json() : {}, open = (s) => JSON.parse(crypto.privateDecrypt({ key: pg.privateKey, padding: PAD }, Buffer.from(s, "base64")).toString());
      const check = (o, sig) => crypto.createVerify("SHA256").update(JSON.stringify(o)).verify(merchant.publicKey, sig, "base64");
      if (p.includes("/check-out/initialize/")) {
        const o = open(d.sensitiveData); if (!check(o, d.signature)) return send({ message: "Bad signature" });
        const ref = crypto.randomBytes(12).toString("hex"); state.nagad.set(ref, { orderId: o.orderId, status: "Pending" });
        const reply = { paymentReferenceId: ref, challenge: "c1", acceptDateTime: "20260101000000" };
        return send({ sensitiveData: crypto.publicEncrypt({ key: merchant.publicKey, padding: PAD }, Buffer.from(JSON.stringify(reply))).toString("base64"), signature: crypto.createSign("SHA256").update(JSON.stringify(reply)).sign(pg.privateKey, "base64") });
      }
      const ref = p.split("/").pop(), v = state.nagad.get(ref);
      if (p.includes("/check-out/complete/")) { const o = open(d.sensitiveData); if (!check(o, d.signature) || o.challenge !== "c1") return send({ status: "Fail", message: "Bad signature" }); v.amount = o.amount; return send({ status: "Success", callBackUrl: `http://127.0.0.1:${port}/pay/nagad?ref=${ref}` }); }
      if (p.includes("/verify/payment/")) return send({ status: v?.status ?? "NotFound", merchantId: "683002007104225", orderId: v?.orderId, amount: v?.amount, issuerPaymentRefNo: `NG${ref.slice(0, 8)}` });
    }
    if (p.startsWith("/graph/")) { state.meta.push({ path: p, auth: req.headers.authorization, body: json() }); return send({ events_received: 1 }); }
    if (p.startsWith("/pay/")) { res.writeHead(200, { "Content-Type": "text/html" }); return res.end("<h1>Test gateway</h1>"); }
    send({ error: "unknown", p }, 404);
  }).listen(port);
  const mail = net.createServer((s) => {
    let buf = "", data = false, m = { to: [], raw: "" }; s.on("error", () => {});
    s.write("220 test\r\n");
    s.on("data", (d) => {
      buf += d;
      for (;;) {
        if (data) { const i = buf.indexOf("\r\n.\r\n"); if (i < 0) return; m.raw = buf.slice(0, i); buf = buf.slice(i + 5); data = false; state.mails.push({ ...m, text: m.raw.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) }); m = { to: [], raw: "" }; s.write("250 ok\r\n"); continue; }
        const i = buf.indexOf("\r\n"); if (i < 0) return;
        const l = buf.slice(0, i); buf = buf.slice(i + 2);
        if (/^RCPT/i.test(l)) m.to.push(l.match(/<(.+?)>/)[1]);
        if (/^DATA/i.test(l)) { data = true; s.write("354 go\r\n"); } else if (/^QUIT/i.test(l)) { s.end("221 bye\r\n"); return; } else s.write("250 ok\r\n");
      }
    });
  }).listen(smtp);
  return () => { web.close(); web.closeAllConnections(); mail.close(); };
}
