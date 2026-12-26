import { getSetting } from "../lib/settings";
import { themeCss } from "../lib/theme";
import { asset, IS_ADMIN } from "./url";
export function match<P>(routes: [string, P, string?][], path: string) {
  const a = path.split("/").filter(Boolean).map(decodeURIComponent);
  for (const [r, page, group] of routes) { const b = r.split("/").filter(Boolean), params: Record<string, string> = {}; if (a.length === b.length && b.every((s, i) => (s[0] === ":" ? ((params[s.slice(1)] = a[i]!), true) : s === a[i]))) return { page, params, group }; }
  return null;
}
export const query = (s: URLSearchParams) => { const q: Record<string, string | string[]> = {}; for (const k of new Set(s.keys())) { const v = s.getAll(k); q[k] = v.length > 1 ? v : v[0]!; } return q; };
export async function paint() {
  const b = await getSetting("brand"); let e = document.getElementById("theme") as HTMLStyleElement | null; if (!e) { e = document.createElement("style"); e.id = "theme"; document.head.append(e); }
  const css = themeCss(b); if (e.textContent !== css) e.textContent = css; try { localStorage.setItem("kt-theme-css", css); } catch { /* full */ }
  const icon = document.querySelector<HTMLLinkElement>("link[rel=icon]"); if (icon && b.icon && icon.dataset.of !== b.icon) icon.href = asset(b.icon);
}
/** The first visit has no saved colours, so the plain cover stays until everything is known. */
/** Tries the water out, unseen on top of the blurred picture, before it starts. Changing over halfway would tear the effect apart. */
async function pace(c: HTMLElement) {
  const e = document.createElement("i"); e.style.cssText = "position:absolute;inset:0;z-index:9;opacity:.01"; c.append(e); e.animate([{ backdropFilter: "blur(44px) saturate(1.35)" }, { backdropFilter: "blur(20px) saturate(1.2)" }], { duration: 400, fill: "both" });
  const t: number[] = []; await new Promise<void>((r) => { const f = (x: number) => { t.push(x); if (t.length < 9 && x - t[0]! < 450) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); e.remove();
  const slow = t.length < 4 || (t.at(-1)! - t[2]!) / (t.length - 3) > 40; if (slow) document.documentElement.classList.add("calm");
  // Slow twice in a row: this phone gets the lighter pages from now on, without being tried again.
  try { const was = localStorage.getItem("kt-slow"); if (slow && was) { localStorage.setItem("kt-calm", "1"); localStorage.setItem("kt-lite", "1"); } else if (slow) localStorage.setItem("kt-slow", "1"); else localStorage.removeItem("kt-slow"); } catch { /* private mode */ }
}
/** The page as it stands behind the veil, to be shown out of focus. The bar at the top keeps its room but is left out, it does not move with the page. */
function likeness() {
  const v = document.createElement("div"), body = document.createElement("div"), main = document.getElementById("main"); v.className = "fog veil"; v.inert = true; body.style.transform = `translateY(${-Math.round(scrollY)}px)`; v.append(body);
  for (const e of [main?.parentElement?.querySelector("header"), main]) { if (!e) continue; const c = e.cloneNode(true) as HTMLElement; c.querySelectorAll("video, canvas, iframe, script, dialog").forEach((x) => x.remove()); for (const x of [c, ...c.querySelectorAll<HTMLElement>("[id]")]) x.removeAttribute("id"); if (e !== main) c.style.visibility = "hidden"; c.querySelectorAll<HTMLElement>(".rise").forEach((x) => { x.style.animation = "none"; }); if (e === main) for (const x of c.children) (x as HTMLElement).style.animation = "none"; body.append(c); }
  return v;
}
export function uncover() {
  const c = document.getElementById("wait"); if (!c) return;
  const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)").matches || IS_ADMIN || "plain" in c.dataset;
  // What is on the page has come in under the veil. Without this its entrance would play once more when the veil is taken away.
  if (calm) { c.style.transition = "opacity .4s"; c.style.opacity = "0"; c.style.pointerEvents = "none"; return void setTimeout(() => { document.querySelectorAll<HTMLElement>(".rise").forEach((e) => { e.style.animation = "none"; }); c.remove(); window.dispatchEvent(new Event("kt:arrived")); }, 420); }
  // The page is still being drawn at this moment. Starting now would skip half of the effect, so it waits for a quiet moment and the first picture.
  const w = window as unknown as { requestIdleCallback?: (f: () => void, o: object) => number }, quiet = new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => (w.requestIdleCallback ? w.requestIdleCallback(() => r(), { timeout: 900 }) : setTimeout(r, 150)))));
  const pic = document.querySelector<HTMLImageElement>("#main img"), seen = pic ? pic.decode().catch(() => {}) : null;
  const phone = matchMedia("(pointer: coarse)").matches, fog = c.querySelector<HTMLElement>(".fog");
  // On the homepage the blurred picture stands for a moment first, so the eye has time to see it turn clear.
  const hold = c.querySelector(".aurora, .film") ? new Promise((r) => setTimeout(r, Math.max(0, 650 - performance.now()))) : null;
  void Promise.all([hold, Promise.race([Promise.all([quiet, seen]), new Promise((r) => setTimeout(r, 1300))]).then(() => (phone && !root.classList.contains("calm") ? pace(c) : undefined))]).then(async () => {
    // Phones that cannot keep up: the same picture in three strengths, blurred once and then only faded.
    const lite = root.classList.contains("calm"), veils = lite && fog ? [7, 19].map((n) => { const v = fog.matches(".plain") ? likeness() : (fog.cloneNode(true) as HTMLElement); v.style.filter = `blur(${n}px) saturate(1.2)`; fog.before(v); return v; }) : [];
    if (veils.length) { veils.push(fog!); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
    // The drop lands: rings run outwards like a lens, the page behind them turns sharp and settles back into place.
    const d = document.createElement("div"); d.id = "drop"; d.setAttribute("aria-hidden", "true"); d.innerHTML = '<s></s><b class="drop-ring"></b><b class="drop-ring"></b><b class="drop-ring"></b>'; document.body.append(d);
    // What is on the page is already in its place: entrance effects of its own would make it vanish and come back.
    const stand = () => document.querySelectorAll<HTMLElement>("#main > *, .rise").forEach((e) => { e.style.animation = "none"; });
    stand(); root.classList.add("arrive"); c.classList.add("gone");
    // Its own animation, next to the ones the page already has, so none of those starts over.
    const zoom = [{ scale: "1.2" }, { scale: "1" }], how: KeyframeAnimationOptions = { duration: 1200, delay: 40, fill: "both", easing: "cubic-bezier(0.3, 0.3, 0.2, 1)" };
    if (veils.length) { for (const f of veils) f.animate(zoom, how); const out = (e: HTMLElement, delay: number, duration: number) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration, delay, fill: "both", easing: "ease-in-out" }); out(veils[2]!, 60, 380); out(veils[1]!, 330, 340); out(c, 590, 440); }
    let done: Promise<void> = Promise.resolve();
    const m = (phone && scrollY < 2 && document.querySelector<HTMLElement>("[data-home] .film-stage, [data-home] .aurora")) || document.querySelector<HTMLElement>("#main > *"); if (m) { m.style.transformOrigin = m.matches(".film-stage") ? "50% 50svh" : m.matches(".aurora") ? "50% 50%" : `50% calc(50svh + ${Math.round(scrollY)}px)`; const z = m.animate(zoom, how); done = z.finished.then(() => { z.cancel(); m.style.transformOrigin = ""; }, () => {}); } setTimeout(() => c.remove(), lite ? 1150 : 420);
    // Everything that measures the page does so again once it stands still.
    const later = new Promise((r) => setTimeout(r, 1400)); void Promise.all([later, Promise.race([done, new Promise((r) => setTimeout(r, 4000))])]).then(() => { d.remove(); stand(); root.classList.remove("arrive"); window.dispatchEvent(new Event("kt:arrived")); });
  });
}
export const Trouble = ({ title, text }: { title: string; text: string }) => <main className="grid min-h-svh place-items-center px-6 text-center"><div className="max-w-xl"><h1 className="font-serif text-4xl font-light">{title}</h1><p className="mt-5 text-lg text-smoke">{text}</p><button className="btn btn-ink mt-8" onClick={() => location.reload()}>Try again</button></div></main>;

