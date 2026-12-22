/** Stands where Supabase's own front door stands: one address for login, data, files and functions. */
import http from "node:http"; import { readFileSync } from "node:fs";
const TO = { "/auth/v1": ["127.0.0.1", 9999, ""], "/rest/v1": ["127.0.0.1", 3001, ""], "/storage/v1": ["127.0.0.1", 5000, ""], "/functions/v1": ["127.0.0.1", 9000, ""] };
const C = { "access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization, apikey, x-client-info, content-type, prefer, accept-profile, content-profile, range, x-upsert, cache-control, x-supabase-api-version, x-retry-count, x-test-ip, x-test-country", "access-control-allow-methods": "*, PATCH, PUT, DELETE", "access-control-expose-headers": "*, content-range" };
export const startGateway = (port = 54321) => { const s = http.createServer((q, r) => {
  const k = Object.keys(TO).find((x) => q.url.startsWith(x)); if (!k) return r.writeHead(404).end();
  if (q.method === "OPTIONS") return r.writeHead(204, C).end();
  const [host, p] = TO[k], h = { ...q.headers };
  // Cloudflare would write these. A visitor can't set them there, so the tests use their own header names.
  delete h["cf-connecting-ip"]; delete h["x-forwarded-for"]; h["cf-connecting-ip"] = h["x-forwarded-for"] = q.headers["x-test-ip"] ?? "127.0.0.1"; if (q.headers["x-test-country"]) h["cf-ipcountry"] = q.headers["x-test-country"];
  const K = JSON.parse(readFileSync(new URL("./.env.json", import.meta.url), "utf8")); if (h.authorization === "Bearer sb_publishable_test") delete h.authorization; if (h.apikey === "sb_publishable_test") h.apikey = K.anon; if (h.apikey === "sb_secret_test") h.apikey = K.service;
  if (!h.authorization && h.apikey) h.authorization = `Bearer ${h.apikey}`;
  const o = http.request({ host, port: p, method: q.method, path: q.url.slice(k.length) || "/", headers: h }, (a) => { const out = { ...a.headers }; for (const x of Object.keys(out)) if (x.startsWith("access-control")) delete out[x]; r.writeHead(a.statusCode, { ...out, ...C }); a.pipe(r); });
  o.on("error", () => r.writeHead(502, C).end("{}")); q.pipe(o);
}); return new Promise((ok) => s.listen(port, () => ok(() => s.close()))); };
if (process.argv[1]?.endsWith("gateway.mjs")) { await startGateway(); console.log("gateway"); }
