import { boot } from "../lib/boot";
/** Cookies don't exist for files opened from disk, so a copy is kept in localStorage. */
const read = () => { const m = new Map<string, string>(); try { for (const k of Object.keys(localStorage)) if (k.startsWith("ck:")) m.set(k.slice(3), localStorage.getItem(k)!); } catch { /* private mode */ } for (const c of document.cookie.split("; ")) { const i = c.indexOf("="); if (i > 0) m.set(c.slice(0, i), c.slice(i + 1)); } return m; };
export const cookies = async () => { const m = read(); return { has: (k: string) => m.has(k), get: (k: string) => (m.has(k) ? { value: m.get(k)! } : undefined) }; };
export const headers = async () => { const b = await boot(), h: Record<string, string | null> = { "accept-language": navigator.language, "user-agent": navigator.userAgent, "cf-ipcountry": b.country, "x-real-ip": b.ip }; return { get: (k: string) => h[k] ?? null } as unknown as Headers; };
