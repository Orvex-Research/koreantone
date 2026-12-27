import { cloneElement, isValidElement, startTransition, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { asset, fromUrl, here, IS_ADMIN, toHref, type Spot, hush } from "./url";
export class Go extends Error { constructor(public to: string) { super("redirect"); } }
export class Missing extends Error {}
export const caches = new Map<string, { at: number; v: Promise<unknown> }>();
let spot = here(); const subs = new Set<() => void>(), sub = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
/** What the visitor sees. While the next page is still loading that is the page before, so header and content always change together. */
let seen = spot; const tell = () => { seen = spot; subs.forEach((f) => f()); };
export const useSpot = () => useSyncExternalStore(sub, () => seen);
let show: (again: boolean, hash?: string, y?: number) => void = () => {};
const file = (s: Spot) => (s.pathname.startsWith("/admin") ? "admin" : "store");
/** On phones a menu slides out before the next page is drawn. Both at once would make it stick halfway. The data is asked for meanwhile, so nothing is lost. */
let sliding: Promise<void> | null = null;
function leaving() {
  const open = matchMedia("(pointer: coarse)").matches && !!document.querySelector("dialog.sheet[open], dialog.drawer[open]"); dispatchEvent(new Event("kt:leave"));
  if (open) { const mine = (sliding = new Promise<void>((r) => setTimeout(r, 430)).then(() => { if (sliding === mine) sliding = null; })); }
}
export function navigate(to: string, o: { replace?: boolean; scroll?: boolean } = {}) {
  const href = toHref(to), s = fromUrl(href), shown = hush(href);
  // Another site, the other half of this one, or a page opened straight from disk: an ordinary page load.
  if (!s || (file(s) === "admin") !== IS_ADMIN || location.protocol === "file:") return o.replace ? location.replace(href) : location.assign(href);
  if (!o.replace) { history.replaceState({ y: scrollY }, ""); const x = window as unknown as { KT_SHY?: number; gtag?: (...a: unknown[]) => void }; if (x.KT_SHY) x.gtag?.("set", { page_location: new URL(shown, document.baseURI).href }); history.pushState({ y: 0 }, "", shown); } else history.replaceState({ y: 0 }, "", shown);
  spot = s; leaving(); if (s.pathname === seen.pathname) tell(); show(false, s.hash, o.scroll === false ? scrollY : 0);
}
/** A page whose data was already asked for while the pointer was still on its link. */
let early: { key: string; at: number; v: Promise<ReactNode>; ready: boolean } | null = null;
const keyOf = (s: Spot) => `${s.pathname}?${s.search}`;
/** A thin line at the top while something is on its way, so a click always shows at once that it was heard. */
const busy = (on: boolean) => { let b = document.getElementById("bar"); if (!b) { if (!on) return; b = document.createElement("div"); b.id = "bar"; b.setAttribute("aria-hidden", "true"); document.body.append(b); } b.className = on ? "on" : "end"; };
/** The product picture that was tapped. It grows into the picture on the next page where the browser can do that. */
let tapped: HTMLElement | null = null;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const inView = (e: Element | null) => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40; };
/** True while the page that is about to be drawn starts at its top, so what lies below the screen may follow a moment later. */
export let lazy = true;
/** Heavy work such as 3D waits here until a page change has played. Started in between, it makes the picture stop halfway and jump. */
let moving: Promise<void> | null = null;
export const settled = async () => { while (moving) await moving; };
/** Where someone was on this page before they left the site and came back. A reload starts at the top. */
export const resume = () => { const n = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type; return n === "back_forward" ? Number(history.state?.y) || 0 : 0; };
let turn: { skipTransition(): void } | null = null, ended = -1e4;
/** While pages fade, the browser gives every press to the page as a whole. The change is then cut short and the press handed on to what stands there. */
const press = (e: MouseEvent) => { if (e.target !== document.documentElement || (!turn && performance.now() - ended > 400)) return; /* pressed during the change, let go just after it */ const { clientX: x, clientY: y } = e; turn?.skipTransition(); void settled().then(() => requestAnimationFrame(() => { const t = document.elementFromPoint(x, y)?.closest<HTMLElement>("a, button, input, textarea, select, label, summary"); if (t?.matches("input, textarea, select")) t.focus(); t?.click(); })); };
const frame = (e: HTMLElement | null) => (e instanceof HTMLImageElement ? e.parentElement : null);
/**
 * One page turns into the next: the new one fades in on top of the old one, so nothing white shows between them.
 * A tapped product picture grows into the product page, and shrinks back to its card on the way back.
 */
function swap(draw: () => void, y: number, hash: string, from: HTMLElement | null, slug: string) {
  const root = document.documentElement, place = () => { if (hash.length < 2) scrollTo({ top: y, behavior: "instant" }); };
  // From now on pages arrive by fading over each other. Their own entrance effects would start again afterwards and flash.
  root.classList.add("moved"); lazy = !y && hash.length < 2;
  if (!("startViewTransition" in document) || calm() || document.visibilityState !== "visible") { flushSync(draw); return place(); }
  const names: HTMLElement[] = [], over = (e: HTMLElement | null) => { e?.closest("article, [data-card]")?.querySelectorAll<HTMLElement>("[data-over]").forEach((x, i) => { x.style.setProperty("view-transition-name", `over-${i}`); x.style.setProperty("view-transition-class", "over"); names.push(x); }); }, plain = () => { for (const x of names.splice(0)) { x.style.removeProperty("view-transition-name"); x.style.removeProperty("view-transition-class"); } };
  const boxes: HTMLElement[] = [], bare = (e: HTMLElement | null) => { const b = frame(e); if (b) { b.style.backgroundColor = "transparent"; boxes.push(b); } };
  if (from) { from.style.viewTransitionName = "product"; bare(from); over(from); root.dataset.zoom = from.matches("[data-zoom-to]") ? "back" : "in"; }
  let to: HTMLElement | null = null;
  const v = document.startViewTransition(async () => {
    if (from) from.style.viewTransitionName = ""; plain();
    const small = from instanceof HTMLImageElement ? from.currentSrc : "";
    flushSync(draw); place(); if (!from) return;
    to = document.querySelector<HTMLElement>("[data-zoom-to]") ?? [...document.querySelectorAll<HTMLAnchorElement>("#main a[href]")].filter((a) => slug && fromUrl(a.href)?.pathname === slug).map((a) => (a.closest("article, [data-card]") ?? a).querySelector<HTMLElement>("img")).find(inView) ?? null;
    if (!to) return; to.style.viewTransitionName = "product"; bare(to); over(to);
    // Until the large picture has arrived, the small one that was tapped stands in its place. An empty box would make the picture vanish on the way.
    const big = to.querySelector("img"); if (small && big && !(big.complete && big.naturalWidth)) { const box = big.parentElement!; box.style.background = `center / cover no-repeat url("${small}")`; big.style.opacity = "0"; const done = () => { big.style.opacity = ""; setTimeout(() => { box.style.background = ""; }, 60); }; void big.decode().then(done, done); }
    const pic = to instanceof HTMLImageElement ? to : to.querySelector("img"); if (pic) await Promise.race([pic.decode().catch(() => {}), new Promise((r) => setTimeout(r, small ? 60 : 200))]);
  });
  turn = v;
  const mine = (moving = v.finished.catch(() => {}).then(() => { if (moving === mine) { moving = null; turn = null; ended = performance.now(); delete root.dataset.zoom; } if (to) to.style.viewTransitionName = ""; plain(); boxes.forEach((b) => { b.style.backgroundColor = ""; }); }));
  v.ready.catch(() => {});
}
/** `keep` redraws with what was just fetched instead of asking for everything again. */
export const refresh = (keep?: boolean) => { early = null; if (keep !== true) caches.clear(); show(true); };
/** Pages were written as functions that wait for their data. This runs them, however deep they sit, before React draws anything. */
export async function settle(n: ReactNode): Promise<ReactNode> {
  if (Array.isArray(n)) return Promise.all(n.map(settle));
  if (!isValidElement<Record<string, unknown>>(n)) return n;
  if (typeof n.type === "function" && n.type.constructor.name === "AsyncFunction") { const r = await settle(await (n.type as (p: object) => Promise<ReactNode>)(n.props)); return isValidElement(r) && n.key != null ? cloneElement(r, { key: n.key }) : r; }
  const kids = n.props.children as ReactNode;
  if (kids == null || typeof kids !== "object") return n;
  const done = await settle(kids);
  return Array.isArray(done) ? cloneElement(n, {}, ...done) : cloneElement(n, {}, done);
}
export type Build = (s: Spot, again: boolean) => Promise<ReactNode>;
/** `wait` draws the frame of the next page at once, before its data is there. */
export function Router({ build, fail, first, wait }: { wait?: (s: Spot) => ReactNode; build: Build; fail: (e: unknown, again: () => void) => ReactNode; first?: () => void }) {
  const [view, set] = useState<ReactNode>(null);
  useEffect(() => {
    let turnNo = 0, begun = false, shown = "", hover: ReturnType<typeof setTimeout> | undefined;
    const run = async (again: boolean, hash = "", y = 0) => {
      const id = ++turnNo;
      let next: ReactNode; const at = spot, k = keyOf(at), pre = !again && early?.key === k && Date.now() - early.at < 8000 ? early : null; early = null;
      const data = begun && !again && sliding ? (pre?.v ?? build(at, again)) : null; let got = false; data?.then(() => { got = true; }, () => {}); // asked for before the menu is gone
      if (data) { busy(true); await sliding; if (id !== turnNo) return; }
      if (begun && !again) { busy(true); if (!pre?.ready && !got && at.pathname !== shown) { const w = wait?.(at); if (w) { tell(); set(w); shown = at.pathname; scrollTo({ top: 0, behavior: "instant" }); } } }
      try { next = await (data ?? pre?.v ?? build(at, again)); }
      catch (e) { if (id !== turnNo) return; if (e instanceof Go) return void navigate(e.to, { replace: true }); next = fail(e, () => void run(true)); }
      if (id !== turnNo) return;
      if (!again) busy(false); shown = at.pathname;
      const pic = tapped, before = seen.pathname, turned = begun && !again && !IS_ADMIN && at.pathname !== before; tapped = null;
      if (turned) {
        const big = before.startsWith("/product/") ? document.querySelector<HTMLElement>("[data-zoom-to]") : null, from = at.pathname.startsWith("/product/") ? (pic?.isConnected ? pic : null) : inView(big) ? big : null;
        // The browser draws a moment later. Whoever has pressed Back by then must not get this page on top of the one they asked for.
        swap(() => { if (id !== turnNo) return; tell(); set(next); }, y, hash, from, before);
      } else if (!begun && y) { flushSync(() => set(next)); scrollTo({ top: y, behavior: "instant" }); }
      else { if (seen !== at) tell(); startTransition(() => set(next)); }
      if (!begun) { begun = true; first?.(); }
      if (!again) requestAnimationFrame(() => setTimeout(() => { const el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); const l = (window as { __lenis?: { scrollTo(y: number, o: object): void } }).__lenis; if (el) el.scrollIntoView(); else if (l) l.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: "instant" }); }));
    };
    show = run; history.scrollRestoration = "manual";
    const pop = (e: PopStateEvent) => { const s = here(), same = s.pathname + s.search === spot.pathname + spot.search; spot = s; leaving(); if (s.pathname === seen.pathname) tell(); if (!same) void run(false, s.hash, e.state?.y ?? 0); };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a"); if (!a) return;
      const raw = a.getAttribute("href") ?? "";
      if (raw.startsWith("/api/")) { e.preventDefault(); return void import("./files").then((m) => m.download(raw)); }
      if (a.target && a.target !== "_self" || a.hasAttribute("download") || !raw) return;
      // With a <base> in the page, the browser would leave for the homepage on "#reviews".
      if (raw.startsWith("#")) { const t = document.getElementById(decodeURIComponent(raw.slice(1))); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); t.tabIndex = -1; t.focus({ preventScroll: true }); } return; }
      const s = fromUrl(a.href); if (!s || (file(s) === "admin") !== IS_ADMIN || location.protocol === "file:") return;
      if (s.pathname.startsWith("/product/")) { tapped = (a.closest("article, [data-card]") ?? a).querySelector<HTMLElement>("img"); if (tapped && !calm()) tapped.animate([{ scale: "1" }, { scale: "1.07" }], { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished.then((x) => setTimeout(() => x.cancel(), 1200)).catch(() => {}); } else tapped = null;
      e.preventDefault(); navigate(`${s.pathname}${s.search.size ? `?${s.search}` : ""}${s.hash}`);
    };
    const submit = (e: SubmitEvent) => { const f = e.target as HTMLFormElement; if (e.defaultPrevented || f.method !== "get") return; e.preventDefault(); const q = new URLSearchParams([...new FormData(f)].filter((x): x is [string, string] => typeof x[1] === "string" && x[1] !== "")); navigate(`${spot.pathname}${q.size ? `?${q}` : ""}`); };
    const near = (e: Event) => { const a = (e.target as Element).closest?.("a"), s = a && fromUrl(a.href); if (s?.pathname.startsWith("/product/")) void import("../lib/catalog").then((m) => m.getProduct(decodeURIComponent(s.pathname.slice(9)))).then((p) => { const u = p?.images[0]?.url; if (u) new Image().src = asset(u); }).catch(() => {}); };
    // In the admin every link is asked for a moment before the click, which hides most of the way to the database and back.
    const load = (e: Event) => { clearTimeout(hover); const a = (e.target as Element).closest?.("a"), s = a && !a.target && a.getAttribute("href") && fromUrl(a.href); if (!s || file(s) !== "admin" || location.protocol === "file:") return; const k = keyOf(s); if (k === keyOf(spot) || (early?.key === k && Date.now() - early.at < 6000)) return; hover = setTimeout(() => { const x = { key: k, at: Date.now(), v: build(s, false), ready: false }; x.v.then(() => { x.ready = true; }, () => { if (early === x) early = null; }); early = x; }, e.type === "pointerover" ? 60 : 0); };
    if (IS_ADMIN) { document.addEventListener("pointerover", load, { passive: true }); document.addEventListener("pointerdown", load, { passive: true }); }
    else { document.addEventListener("pointerover", near, { passive: true }); document.addEventListener("touchstart", near, { passive: true }); }
    addEventListener("popstate", pop); document.addEventListener("click", press); document.addEventListener("click", click); document.addEventListener("submit", submit);
    // Coming back from another site keeps the place: it is noted when the page is left, and taken up again here.
    const note = () => { if (document.visibilityState === "hidden") history.replaceState({ ...history.state, y: Math.round(scrollY) }, ""); }, leave = () => history.replaceState({ ...history.state, y: Math.round(scrollY) }, "");
    addEventListener("pagehide", leave); document.addEventListener("visibilitychange", note);
    const from = spot.hash.length > 1 ? 0 : resume(); lazy = !from;
    void run(false, spot.hash, from);
    return () => { removeEventListener("pagehide", leave); document.removeEventListener("visibilitychange", note); removeEventListener("popstate", pop); document.removeEventListener("click", press); document.removeEventListener("click", click); document.removeEventListener("submit", submit); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return view;
}
export type Meta = Record<string, any>;
/** Fills in the title and description that search engines and browser tabs read. */
export function head(m: Meta, base: { title: string; template: string; description: string; image: string; index: boolean; site: string; canonical?: string; verify: Record<string, string> }) {
  const set = (k: "name" | "property", n: string, v?: string | null) => { let e = document.head.querySelector<HTMLMetaElement>(`meta[${k}="${n}"]`); if (!v) return e?.remove(); if (!e) { e = document.createElement("meta"); e.setAttribute(k, n); document.head.append(e); } e.content = v; };
  const t = typeof m.title === "string" ? base.template.replace("%s", m.title) : m.title?.absolute ?? base.title, d = m.description ?? base.description, img = m.openGraph?.images?.[0]?.url ?? base.image;
  document.title = t; set("name", "description", d); set("property", "og:title", m.openGraph?.title ?? t); set("property", "og:description", d); set("property", "og:site_name", base.site); set("property", "og:type", "website"); set("property", "og:image", img ? new URL(toHref(img), document.baseURI).href : null); set("name", "twitter:card", "summary_large_image");
  set("name", "robots", base.index && m.robots?.index !== false ? "index, follow, max-image-preview:large" : m.robots?.follow && base.index ? "noindex, follow" : "noindex");
  for (const [k, v] of Object.entries(base.verify)) set("name", k, v);
  let l = document.head.querySelector<HTMLLinkElement>("link[rel=canonical]"); const c = m.alternates?.canonical;
  if (!c || !base.canonical) return l?.remove(); if (!l) { l = document.createElement("link"); l.rel = "canonical"; document.head.append(l); } l.href = new URL(toHref(c).replace(/^(index\.html|\.\/)/, ""), base.canonical).href;
}
