import { getSetting } from "../lib/settings";
import { themeCss } from "../lib/theme";
import { asset } from "./url";
export function match<P>(routes: [string, P, string?][], path: string) {
  const a = path.split("/").filter(Boolean).map(decodeURIComponent);
  for (const [r, page, group] of routes) { const b = r.split("/").filter(Boolean), params: Record<string, string> = {}; if (a.length === b.length && b.every((s, i) => (s[0] === ":" ? ((params[s.slice(1)] = a[i]!), true) : s === a[i]))) return { page, params, group }; }
  return null;
}
export const query = (s: URLSearchParams) => { const q: Record<string, string | string[]> = {}; for (const k of new Set(s.keys())) { const v = s.getAll(k); q[k] = v.length > 1 ? v : v[0]!; } return q; };
export async function paint() {
  const b = await getSetting("brand"); let e = document.getElementById("theme") as HTMLStyleElement | null; if (!e) { e = document.createElement("style"); e.id = "theme"; document.head.append(e); }
  const css = themeCss(b); if (e.textContent !== css) e.textContent = css; try { localStorage.setItem("kt-theme-css", css); } catch { /* full */ }
  const icon = document.querySelector<HTMLLinkElement>("link[rel=icon]"); if (icon && b.icon) icon.href = asset(b.icon);
}
/** The first visit has no saved colours, so the plain cover stays until everything is known. */
export const uncover = () => { const c = document.getElementById("wait"); if (c) { c.classList.add("gone"); setTimeout(() => c.remove(), 600); } };
export const Trouble = ({ title, text }: { title: string; text: string }) => <main className="grid min-h-svh place-items-center px-6 text-center"><div className="max-w-xl"><h1 className="font-serif text-4xl font-light">{title}</h1><p className="mt-5 text-lg text-smoke">{text}</p><button className="btn btn-ink mt-8" onClick={() => location.reload()}>Try again</button></div></main>;

