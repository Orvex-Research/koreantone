import { createClient } from "@supabase/supabase-js";
import { ApiError } from "./client";
import { IS_ADMIN } from "../web/url";
import { SAMPLES, unsample } from "./photos";
type Config = { url: string; key: string; site?: string; geocode?: string };
export const CONFIG: Config = { ...(window as unknown as { KT_CONFIG?: Config }).KT_CONFIG } as Config;
export const configured = /^https?:\/\/.+/.test(CONFIG.url ?? "") && !/YOUR-/.test(`${CONFIG.url}${CONFIG.key}`);
// Read before the login library tidies the address bar.
export const RECOVERY = /type=recovery/.test(location.hash), LINK_ERROR = new URLSearchParams(location.hash.slice(1)).get("error_description");
const url = configured ? CONFIG.url.replace(/\/+$/, "") : "http://localhost", key = configured ? CONFIG.key : "none";
const reads: typeof fetch = async (u, o) => { const r = await fetch(u, o); if (!/\/rest\//.test(String(u instanceof Request ? u.url : u)) || !/json/.test(r.headers.get("content-type") ?? "")) return r; return new Response(unsample(await r.text()), { status: r.status, statusText: r.statusText, headers: r.headers }); };
/** The shop and the admin page keep separate logins, so signing out of one leaves the other alone. */
export const sb = createClient(url, key, { auth: { storageKey: IS_ADMIN ? "kt-admin" : "kt-user", flowType: "implicit" }, ...(!SAMPLES && { global: { fetch: reads } }) });
/** A second connection that remembers nothing, for checking a password or creating someone else's login. */
export const guest = () => createClient(url, key, { auth: { storageKey: "kt-once", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
export function fail(e: { message?: string; details?: string | null; code?: string }, status = 0): never {
  let f: Record<string, string> | undefined; try { f = JSON.parse(e.details || "null") ?? undefined; } catch { /* plain text */ }
  const n = status || Number(/^PT(\d{3})/.exec(e.code ?? "")?.[1] ?? 0), m = e.message ?? "";
  if (/failed to fetch|networkerror|load failed/i.test(m)) throw new ApiError("You seem to be offline. Check your connection and try again.", 0);
  if (e.code === "PGRST202") throw new ApiError("The database needs an update first.", 404);
  if (e.code === "23505") throw new ApiError("That value is already in use.", 409, { slug: "Already in use", code: "Already in use", name: "Already in use" });
  if (e.code === "23503") throw new ApiError("Something else still uses this. Remove it there first.", 409);
  if (e.code === "42501" || e.code === "PGRST116") throw new ApiError("Your role doesn’t allow this.", 403);
  throw new ApiError(m || "Something went wrong. Please try again.", n || 500, f);
}
export async function rpc<T = any>(fn: string, args: object = {}): Promise<T> { const { data, error, status } = await sb.rpc(fn, args); if (error) fail(error, status); return data as T; }
/** Calls the server function that holds the secret keys. */
export async function server<T = any>(body: { do: string } & Record<string, unknown>): Promise<T> {
  const { data: { session } } = await sb.auth.getSession();
  let r: Response; try { r = await fetch(`${url}/functions/v1/store`, { method: "POST", headers: { apikey: key, ...((session || !key.startsWith("sb_")) && { Authorization: `Bearer ${session?.access_token ?? key}` }), "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }); } catch { throw new ApiError("The server function can’t be reached. Install it first: see step 5 of the guide.", 0); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status === 404 && !d.error ? "The server function isn’t installed yet: see step 5 of the guide." : d.error ?? "Something went wrong. Please try again.", r.status, d.fields);
  return d as T;
}
