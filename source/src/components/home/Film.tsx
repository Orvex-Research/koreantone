"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { asset } from "@/web/url";
import { cx } from "@/lib/format";
import { T, useT } from "../I18n";
import { Reel } from "./reel";

export type Step = { title: string; text: string };
export type FilmContent = { title: string; body: string; ctaLabel?: string; ctaHref?: string | null; cta2Label?: string; cta2Href?: string | null; steps?: Step[] };
const TALL = "(orientation: portrait)", SLIM = "(orientation: portrait) and (max-width: 599px)";
/** The end of a sentence is set in italics: the last two words, or the last of two. */
const ends = (s: string) => { const w = s.trim().split(/\s+/), k = w.length > 2 ? 2 : 1; return w.length < 2 ? s : <>{w.slice(0, -k).join(" ")} <i>{w.slice(-k).join(" ")}</i></>; };
/** Which texts stand where: a step is fully there between the inner two numbers of how far one has scrolled. */
const WHEN = [[-1, -1, 0.07, 0.14], [0.2, 0.26, 0.34, 0.4], [0.42, 0.47, 0.54, 0.59], [0.8, 0.88, 2, 2]] as const;
/** Scroll to picture. The film rests a little while a text is read. */
const PATH = [[0, 0], [0.04, 0], [0.26, 0.36], [0.34, 0.42], [0.47, 0.595], [0.55, 0.612], [0.66, 0.665], [0.7, 0.715], [0.9, 1], [1, 1]] as const;
const film = (p: number) => { for (let i = 1; i < PATH.length; i++) { const [b, y] = PATH[i]!, [a, x] = PATH[i - 1]!; if (p <= b) return x + ((y - x) * (p - a)) / (b - a); } return 1; };
const fade = (p: number, w: readonly [number, number, number, number]) => Math.min(1, Math.max(0, p < w[1] ? (p - w[0]) / (w[1] - w[0]) : (w[3] - p) / (w[3] - w[2])));

/**
 * Upright screens: where the film stands at each moment, as [top, height] on the stage. In the film itself the petals run out at the bottom and the lid at the top.
 * So those edges are laid on the edges of the screen, and nothing has to be faded out: the picture stands on the bottom while the jar rises,
 * fills the whole screen while the lid flies off, and draws back for the view from above.
 */
type Spot = [number, number];
const soft = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
function frame(q: number, m: { first: Spot; w: number; low: number; high: number; words: number; slim: boolean }): Spot {
  const least = m.slim ? m.w * 1.2 : (m.w * 9) / 16, fit = (h: number) => Math.max(least, m.slim ? Math.min(h, m.w * 1.36) : h), b = fit(m.high - m.words - 4), d = fit(m.low - m.words - 84);
  const keys: [number, Spot][] = [[0.1, m.first], [0.3, [m.high - b, b]], [0.61, [m.high - b, b]], [0.662, [0, m.high]], [0.89, [0, m.high]], [0.94, [m.high - b, b]], [1, [m.words, d]]];
  if (q <= keys[0]![0]) return m.first; for (let i = 1; i < keys.length; i++) { const [e, to] = keys[i]!, [a, from] = keys[i - 1]!; if (q <= e) { const k = soft((q - a) / (e - a)); return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]; } } return keys.at(-1)![1];
}

/** The opening of the homepage: a flower opens while one scrolls, a jar rises from it and shows what is inside. */
export function Film({ c, shop, strip }: { /** There is a line of news above the menu. */ strip?: boolean; c: FilmContent; shop?: { slug: string; name: string } | null }) {
  const t = useT(), box = useRef<HTMLElement>(null), view = useRef<HTMLCanvasElement>(null), sharp = useRef<HTMLImageElement>(null), words = useRef<(HTMLDivElement | null)[]>([]), [live, setLive] = useState(false), [tall, setTall] = useState(() => matchMedia(TALL).matches), [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lines = t(c.title).split("\n").filter(Boolean), steps = (c.steps ?? []).slice(0, 3);
  useEffect(() => { document.documentElement.dataset.film = ""; return () => { delete document.documentElement.dataset.film; }; }, []);
  // A turned phone or a window made narrow gets the other film.
  useEffect(() => { const m = matchMedia(TALL), f = () => { setLive(false); setTall(m.matches); }; m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => {
    if (still) return;
    const el = box.current!, cv = view.current!, ctx = cv.getContext("2d", { alpha: false })!, phone = matchMedia("(pointer: coarse)").matches, weak = document.documentElement.classList.contains("lite"), pic_ = cv.parentElement!, stage = pic_.parentElement!, slim = matchMedia(SLIM).matches;
    let m: Parameters<typeof frame>[1] | null = null;
    const said: number[] = []; let calm: ReturnType<typeof setTimeout> | undefined, /** The picture that stands there in full quality. */ fine = -1, then = 0, top = 0, len = 1, now = -1, id = 0, gone = false, shown: ImageBitmap | null = null, seen = true;
    const place = () => (scrollY - top) / len, wake = () => { if (!id && !gone && seen) id = requestAnimationFrame(draw); };
    const line = (navigator as { connection?: { type?: string; effectiveType?: string } }).connection, light = weak || line?.type === "cellular" || line?.effectiveType !== undefined && line.effectiveType !== "4g";
    // Weak phones and mobile data get smaller pictures, but all of them: with every second one left out the film moves in steps. Resting always shows full quality.
    const reel = new Reel(asset(`/scenes/bloom/${slim ? (light ? "small" : "tall") : "wide"}.bin?v=6`), slim ? (weak ? 14 : 18) : 14, wake, /2g/.test(line?.effectiveType ?? "") ? 98 : Infinity);
    const paint = (pic: ImageBitmap, best = !phone) => {
      // Upright, the canvas is the picture itself, and the graphics chip moves and sizes it.
      if (tall) { if (cv.width !== pic.width) { cv.width = pic.width; cv.height = pic.height; } return ctx.drawImage(pic, 0, 0); }
      const s = Math.max(cv.width / pic.width, cv.height / pic.height), w = pic.width * s, h = pic.height * s; ctx.imageSmoothingQuality = best ? "high" : "low"; // while a finger moves it, speed counts
      ctx.drawImage(pic, (cv.width - w) * 0.78, (cv.height - h) * 0.5, w, h); };
    const scale = (most: number) => { const d = Math.min(devicePixelRatio || 1, most), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; shown = null; } };
    const size = () => { top = el.getBoundingClientRect().top + scrollY; len = Math.max(1, el.offsetHeight - innerHeight); if (tall) {
        const t = stage.querySelector<HTMLElement>(".film-text")!, over = (t.firstElementChild as HTMLElement).offsetTop, ends = words.current.map((e) => { const p = e?.querySelector<HTMLElement>("p"); return p ? over + p.offsetTop + p.offsetHeight : 0; });
        m = { first: [pic_.offsetTop, pic_.offsetHeight], w: stage.clientWidth, low: t.offsetHeight, high: stage.offsetHeight, words: Math.max(...ends.slice(1), 0) || ends[0]!, slim };
      } else scale(2); wake(); };
    function draw(t = performance.now()) {
      id = 0; const goal = Math.min(1, Math.max(0, place())), before = now;
      // The wheel of a mouse jumps, so the film glides after it. A finger is followed directly.
      now = now < 0 ? goal : now + (goal - now) * (1 - Math.exp(-Math.min(64, Math.max(4, t - then)) / (phone ? 95 : 110))); then = t; if (Math.abs(goal - now) < 0.0003) now = goal;
      words.current.forEach((e, i) => { if (!e) return; const o = fade(now, WHEN[i]!), was = said[i]; said[i] = o; if (o === was && (o === 0 || o === 1)) return; e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${((1 - o) * (now < WHEN[i]![1] ? 26 : -26)).toFixed(1)}px,0)`; e.style.visibility = o < 0.02 ? "hidden" : ""; e.style.pointerEvents = o > 0.6 ? "" : "none"; });
      const q = film(now);
      if (m) {
        const [y, h] = frame(q, m), z = h / m.first[1], w = slim ? h / 1.2 : (h * 16) / 9, eye = slim ? 0.5 - 0.035 * soft((q - 0.61) / 0.05) * soft((0.95 - q) / 0.06) : 0.753 - 0.055 * soft((q - 0.15) / 0.13) - 0.049 * soft((q - 0.71) / 0.18), x = Math.min(0, Math.max(m.w - w, m.w / 2 - eye * w));
        pic_.style.transform = `translate3d(${(x - pic_.offsetLeft).toFixed(2)}px,${(y - m.first[0]).toFixed(2)}px,0) scale(${z.toFixed(4)})`; pic_.style.setProperty("--over", String(1 - soft((q - 0.585) / 0.03))); pic_.style.setProperty("--under", (q < 0.5 ? 1 - soft((q - 0.1) / 0.15) : soft((q - 0.94) / 0.05)).toFixed(3)); pic_.style.setProperty("--deep", q < 0.5 ? "16%" : "5%");
      } else stage.style.setProperty("--under", soft((q - 0.94) / 0.05).toFixed(3));
      if (reel.count) {
        // Even pictures exist in full quality too, so the film comes to rest on one of those.
        const spot = q * (reel.count - 1), rest = now === goal, i = Math.min(reel.count - 1, rest ? Math.round(spot / 2) * 2 : Math.round(spot)), pic = reel.at(i, now >= before ? 1 : -1, Math.abs(q - film(Math.max(0, before))) * (reel.count - 1));
        if (pic && pic !== shown) { shown = pic; paint(pic); setLive(true); if (tall) stage.style.setProperty("--sky", reel.sky(i) ?? ""); }
        const top = sharp.current; clearTimeout(calm); if (!rest && fine >= 0 && top) { fine = -1; top.style.transition = "none"; top.style.opacity = "0"; }
        if (rest && fine !== i && top) calm = setTimeout(() => { const src = asset(`/scenes/bloom/full/${slim ? "tall" : "wide"}${String(i / 2).padStart(3, "0")}.webp?v=6`); if (top.getAttribute("src") !== src) top.src = src; top.decode().then(() => { if (gone || id || top.getAttribute("src") !== src || Math.abs(place() - now) > 0.002 && now > 0 && now < 1) return; fine = i; top.style.transition = "opacity .22s"; top.style.opacity = "1"; top.dataset.full = String(i); }, () => {}); }, 160);
        if (!rest || !reel.done(i)) wake();
      } else if (now !== goal) wake();
    }
    const io = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; wake(); }, { rootMargin: "20%" }), ro = new ResizeObserver(size); io.observe(el); ro.observe(el); size();
    addEventListener("scroll", wake, { passive: true }); addEventListener("resize", size); addEventListener("kt:arrived", size);
    // It is fetched right away, while the opening effect plays, so it is there for the first scroll. People who save data keep the photograph.
    if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) reel.load().catch(() => {});
    return () => { gone = true; pic_.removeAttribute("style"); stage.style.removeProperty("--sky"); stage.style.removeProperty("--under"); cancelAnimationFrame(id); clearTimeout(calm); reel.close(); io.disconnect(); ro.disconnect(); removeEventListener("scroll", wake); removeEventListener("resize", size); removeEventListener("kt:arrived", size); };
  }, [still, tall]);
  const text = "film-say absolute inset-x-0 top-0";
  return (
    <section ref={box} data-film-box aria-label={t("Introduction")} className={cx("film relative", strip && "strip", !still && "film-long")}>
      <div data-stage className="film-stage sticky top-0 h-lvh min-h-[34rem] overflow-hidden">
        <div className="film-pic"><picture><source media={SLIM} srcSet={asset("/scenes/bloom/tall.webp")} /><img src={asset("/scenes/bloom/wide.webp")} alt="" width={1920} height={1080} fetchPriority="high" className={cx("film-first", live && "opacity-0")} /></picture>
          {!still && <canvas ref={view} aria-hidden className={cx("absolute inset-0 size-full", !live && "opacity-0")} />}{!still && <img ref={sharp} alt="" aria-hidden className="film-first" style={{ opacity: 0 }} />}</div>
        <div className="film-text shell">
          <div className="relative">
            <div ref={(e) => { words.current[0] = e; }} className="film-say">
              <h1 className="film-title">{lines.map((l, i) => <span key={i} className={cx("block", i > 0 && "italic")}>{l}</span>)}</h1>
              <p className="film-body"><T>{c.body}</T></p>
              <div className="film-go mt-5 flex flex-wrap gap-2.5 md:mt-8 md:gap-3">{c.ctaLabel && c.ctaHref && <Link href={c.ctaHref} className="btn btn-ink"><T>{c.ctaLabel}</T></Link>}{c.cta2Label && c.cta2Href && <Link href={c.cta2Href} className="btn btn-line"><T>{c.cta2Label}</T></Link>}</div>
            </div>
            {!still && steps.map((s, i) => <div key={i} ref={(e) => { words.current[i + 1] = e; }} className={text} style={{ opacity: 0, visibility: "hidden" }}>
              <h2 className="film-step">{ends(t(s.title))}</h2><p className="film-body"><T>{s.text}</T></p>
              {i === steps.length - 1 && (shop || (c.ctaLabel && c.ctaHref)) && <div className="film-go mt-5 flex md:mt-8"><Link href={shop ? `/product/${shop.slug}` : c.ctaHref!} className="btn btn-ink">{shop ? <T v={{ name: shop.name }}>{"See {name}"}</T> : <T>{c.ctaLabel!}</T>}</Link></div>}
            </div>)}
          </div>
        </div>
      </div>
    </section>
  );
}
