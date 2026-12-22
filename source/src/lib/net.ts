/** Facts about a request. No database access, so it can be used anywhere on the server. */
export function ipOf(h: Headers) {
  // Trust the last hop: the reverse proxy appends the address it actually saw.
  const xff = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return (h.get("x-real-ip") ?? xff?.at(-1) ?? "local").replace(/^::ffff:/, "").slice(0, 64);
}
export const agentOf = (h: Headers) => (h.get("user-agent") ?? "").slice(0, 300);
/** Two-letter country, when the site sits behind Cloudflare, Vercel or a proxy that adds one. */
export const countryOf = (h: Headers) => { const c = (h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? h.get("x-country") ?? "").toUpperCase(); return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : null; };
/** "Chrome on Android", for lists of devices. */
export function deviceName(ua?: string | null) {
  if (!ua) return "Unknown device";
  const os = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "";
  const b = /FBAN|FBAV/.test(ua) ? "Facebook app" : /Instagram/.test(ua) ? "Instagram app" : /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Browser";
  return os ? `${b} on ${os}` : b;
}
