import { execFileSync } from "node:child_process"; import { readFileSync } from "node:fs"; import assert from "node:assert/strict";
export const U = "http://127.0.0.1:54321", keys = JSON.parse(readFileSync(new URL("./.env.json", import.meta.url), "utf8"));
export const sql = (q) => { const t = execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=postgres", "kt-db", "psql", "-h", "127.0.0.1", "-p", "54322", "-U", "postgres", "-d", "postgres", "-Atq", "-v", "ON_ERROR_STOP=1"], { input: q, stdio: ["pipe", "pipe", "pipe"] }).toString().trim(); return t; };
export const row = (q) => { const t = sql(`select to_jsonb(x) from (${q}) x limit 1`); return t ? JSON.parse(t) : null; };
let n = Math.floor(Math.random() * 60000);
/** A visitor with their own address, holding only the public key. */
export function person(token) {
  const ip = `10.${20 + (n >> 8) % 200}.${n++ & 255}.7`, me = { token, ip };
  const go = async (path, method = "GET", body, extra = {}) => { const r = await fetch(U + path, { method, redirect: "manual", headers: { apikey: keys.anon, Authorization: `Bearer ${me.token ?? keys.anon}`, "Content-Type": "application/json", "x-test-ip": me.ip, "user-agent": "Mozilla/5.0 (Linux; Android 14) Chrome/130", ...extra }, body: body === undefined ? undefined : body instanceof URLSearchParams || body instanceof Uint8Array ? body : JSON.stringify(body) }), t = await r.text(); let d = null; try { d = JSON.parse(t); } catch { /* text */ } return { s: r.status, d, t, h: r.headers }; };
  return Object.assign(me, { go, rpc: (f, a = {}) => go(`/rest/v1/rpc/${f}`, "POST", a), fn: (b) => go("/functions/v1/store", "POST", b), get: (q) => go(`/rest/v1/${q}`),
    up: async (email, password, data = {}) => { const r = await go("/auth/v1/signup", "POST", { email, password, data }); me.token = r.d?.access_token; return r; }, in: async (email, password) => { const r = await go("/auth/v1/token?grant_type=password", "POST", { email, password }); if (r.d?.access_token) me.token = r.d.access_token; return r; } });
}
export async function owner(email = "owner@example.com", password = "owner-password-1") {
  if (!row(`select 1 from auth.users where email='${email}'`)) { const r = await fetch(`${U}/auth/v1/admin/users`, { method: "POST", headers: { apikey: keys.service, Authorization: `Bearer ${keys.service}`, "Content-Type": "application/json" }, body: JSON.stringify({ email, password, email_confirm: true }) }); assert.equal(r.status, 200, await r.text()); }
  sql(`select make_owner('${email}')`); const p = person(); assert.equal((await p.in(email, password)).s, 200); return p;
}
export const ok = (r, s = [200, 201, 204]) => { assert.ok([].concat(s).includes(r.s), `expected ${s}, got ${r.s}: ${r.t.slice(0, 260)}`); return r.d; };
export const until = async (f, ms = 8000) => { const e = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > e) throw new Error("timed out waiting"); await new Promise((r) => setTimeout(r, 80)); } };
export function suite() { let pass = 0; const bad = []; return { t: async (name, f) => { try { await f(); pass++; console.log(`  ok    ${name}`); } catch (e) { bad.push(name); console.log(`  FAIL  ${name}\n        ${String(e.stack ?? e).split("\n").slice(0, 7).join("\n        ")}`); } }, end: () => { console.log(`\n${pass} passed, ${bad.length} failed`); return bad.length; } }; }
