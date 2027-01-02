"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { asset } from "@/web/url";
import { cx } from "@/lib/format";
import { T, useT } from "../I18n";
import { Reel } from "./reel";

export type Step = { title: string; text: string };
export type FilmContent = { title: string; body: string; ctaLabel?: string; ctaHref?: string | null; cta2Label?: string; cta2Href?: string | null; steps?: Step[] };
/** Pictures in the film, as film.mjs packs it. */
const COUNT = 195, TALL = "(max-width: 599px) and (max-aspect-ratio: 5/4)";
/** The end of a sentence is set in italics: the last two words, or the last of two. */
const ends = (s: string) => { const w = s.trim().split(/\s+/), k = w.length > 2 ? 2 : 1; return w.length < 2 ? s : <>{w.slice(0, -k).join(" ")} <i>{w.slice(-k).join(" ")}</i></>; };
/** Which texts stand where: a step is fully there between the inner two numbers of how far one has scrolled. */
const WHEN = [[-1, -1, 0.08, 0.17], [0.23, 0.3, 0.42, 0.49], [0.52, 0.59, 0.68, 0.74], [0.78, 0.86, 2, 2]] as const;
/** Scroll to picture. The film rests a little while a text is read. */
const PATH = [[0, 0], [0.05, 0], [0.32, 0.36], [0.42, 0.44], [0.64, 0.68], [0.7, 0.72], [0.9, 1], [1, 1]] as const;
const film = (p: number) => { for (let i = 1; i < PATH.length; i++) { const [b, y] = PATH[i]!, [a, x] = PATH[i - 1]!; if (p <= b) return x + ((y - x) * (p - a)) / (b - a); } return 1; };
const fade = (p: number, w: readonly [number, number, number, number]) => Math.min(1, Math.max(0, p < w[1] ? (p - w[0]) / (w[1] - w[0]) : (w[3] - p) / (w[3] - w[2])));

/** The opening of the homepage: a flower opens while one scrolls, a jar rises from it and shows what is inside. */
export function Film({ c, shop, strip }: { /** There is a line of news above the menu. */ strip?: boolean; c: FilmContent; shop?: { slug: string; name: string } | null }) {
  const t = useT(), box = useRef<HTMLElement>(null), view = useRef<HTMLCanvasElement>(null), sharp = useRef<HTMLImageElement>(null), words = useRef<(HTMLDivElement | null)[]>([]), [live, setLive] = useState(false), [tall, setTall] = useState(() => matchMedia(TALL).matches), [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lines = t(c.title).split("\n").filter(Boolean), steps = (c.steps ?? []).slice(0, 3);
  useEffect(() => { document.documentElement.dataset.film = ""; return () => { delete document.documentElement.dataset.film; }; }, []);
  // A turned phone or a window made narrow gets the other film.
  useEffect(() => { const m = matchMedia(TALL), f = () => { setLive(false); setTall(m.matches); }; m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => {
    if (still) return;
    const el = box.current!, cv = view.current!, ctx = cv.getContext("2d", { alpha: false })!, phone = matchMedia("(pointer: coarse)").matches, weak = document.documentElement.classList.contains("lite");
    const said: number[] = []; let calm: ReturnType<typeof setTimeout> | undefined, /** The picture that stands there in full quality. */ fine = -1, then = 0, top = 0, len = 1, now = -1, id = 0, gone = false, shown: ImageBitmap | null = null, seen = true;
    const place = () => (scrollY - top) / len, wake = () => { if (!id && !gone && seen) id = requestAnimationFrame(draw); };
    const line = (navigator as { connection?: { type?: string; effectiveType?: string } }).connection, light = weak || line?.type === "cellular" || line?.effectiveType !== undefined && line.effectiveType !== "4g";
    // Weak phones and mobile data get smaller pictures, but all of them: with every second one left out the film moves in steps. Resting always shows full quality.
    const reel = new Reel(asset(`/scenes/bloom/${tall ? (light ? "small" : "tall") : "wide"}.bin?v=5`), tall ? (weak ? 14 : 18) : 14, wake, /2g/.test(line?.effectiveType ?? "") ? 98 : Infinity);
    const paint = (pic: ImageBitmap, best = !phone) => { const s = Math.max(cv.width / pic.width, cv.height / pic.height), w = pic.width * s, h = pic.height * s; ctx.imageSmoothingQuality = best ? "high" : "low"; // while a finger moves it, speed counts
      ctx.drawImage(pic, (cv.width - w) * (tall ? 0.5 : 0.78), (cv.height - h) * (tall ? 0.62 : 0.5), w, h); };
    const scale = (most: number) => { const d = Math.min(devicePixelRatio || 1, most), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; shown = null; } };
    const size = () => { top = el.getBoundingClientRect().top + scrollY; len = Math.max(1, el.offsetHeight - innerHeight); scale(tall ? (weak ? 1.75 : 3) : 2); wake(); };
    /** Once it rests, the picture in full quality. */
    const settle = (i: number) => { const top = sharp.current; clearTimeout(calm); if (fine !== i && top) calm = setTimeout(() => { const src = asset(`/scenes/bloom/full/${tall ? "tall" : "wide"}${String(i / 2).padStart(3, "0")}.webp?v=4`); if (top.getAttribute("src") !== src) top.src = src; top.decode().then(() => { if (gone || id || top.getAttribute("src") !== src || Math.abs(place() - now) > 0.002 && now > 0 && now < 1) return; fine = i; top.style.transition = "opacity .22s"; top.style.opacity = "1"; top.dataset.full = String(i); }, () => {}); }, 160); };
    function draw(t = performance.now()) {
      id = 0; const goal = Math.min(1, Math.max(0, place())), before = now;
      // The wheel of a mouse jumps, so the film glides after it. A finger is followed directly.
      now = now < 0 ? goal : now + (goal - now) * (1 - Math.exp(-Math.min(64, Math.max(4, t - then)) / (phone ? 95 : 110))); then = t; if (Math.abs(goal - now) < 0.0003) now = goal;
      words.current.forEach((e, i) => { if (!e) return; const o = fade(now, WHEN[i]!), was = said[i]; said[i] = o; if (o === was && (o === 0 || o === 1)) return; e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${((1 - o) * (now < WHEN[i]![1] ? 26 : -26)).toFixed(1)}px,0)`; e.style.visibility = o < 0.02 ? "hidden" : ""; e.style.pointerEvents = o > 0.6 ? "" : "none"; });
      if (tall) { const k = Math.min(1, now / 0.28); cv.parentElement!.style.transform = `translate3d(0,calc(var(--lift) * ${(k * k * (3 - 2 * k) - 1).toFixed(4)}),0)`; }
      if (reel.count) {
        // Even pictures exist in full quality too, so the film comes to rest on one of those.
        const spot = film(now) * (reel.count - 1), rest = now === goal, i = Math.min(reel.count - 1, rest ? Math.round(spot / 2) * 2 : Math.round(spot)), pic = reel.at(i, now >= before ? 1 : -1, Math.abs(film(now) - film(Math.max(0, before))) * (reel.count - 1));
        if (pic && pic !== shown) { shown = pic; paint(pic); setLive(true); }
        const top = sharp.current; clearTimeout(calm); if (!rest && fine >= 0 && top) { fine = -1; top.style.transition = "none"; top.style.opacity = "0"; }
        if (rest) settle(i);
        if (!rest || !reel.done(i)) wake();
      } else {
        // The film is still on its way, as after making the window wider or narrower: where one stops, the single picture of that place stands in.
        if (now !== goal) { clearTimeout(calm); if (sharp.current && fine >= 0) { fine = -1; sharp.current.style.opacity = "0"; } wake(); } else if (now > 0) settle(Math.round((film(now) * (COUNT - 1)) / 2) * 2);
      }
    }
    const io = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; wake(); }, { rootMargin: "20%" }), ro = new ResizeObserver(size); io.observe(el); ro.observe(el); size();
    addEventListener("scroll", wake, { passive: true }); addEventListener("resize", size); addEventListener("kt:arrived", size);
    // It is fetched right away, while the opening effect plays, so it is there for the first scroll. People who save data keep the photograph.
    // Several megabytes: they come once the opening is over, so the page itself is there sooner. Someone who scrolls gets them at once.
    let asked = false, wait: ReturnType<typeof setTimeout> | undefined; const fetchFilm = () => { if (asked || gone || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; asked = true; clearTimeout(wait); reel.load().catch(() => {}); }, soon = () => { clearTimeout(wait); wait = setTimeout(fetchFilm, 250); };
    const HURRY = ["scroll", "wheel", "touchstart", "pointerdown", "keydown"]; if (document.getElementById("wait") || document.getElementById("drop")) { wait = setTimeout(fetchFilm, 9000); addEventListener("kt:arrived", soon, { once: true }); HURRY.forEach((e) => addEventListener(e, fetchFilm, { passive: true, once: true })); } else fetchFilm();
    // The full-quality picture belongs to this film. Left standing, it would cover the other one.
    const last = sharp.current;
    return () => { gone = true; if (last) { last.style.transition = "none"; last.style.opacity = "0"; last.removeAttribute("src"); delete last.dataset.full; } clearTimeout(wait); removeEventListener("kt:arrived", soon); HURRY.forEach((e) => removeEventListener(e, fetchFilm)); cv.parentElement?.style.removeProperty("transform"); cancelAnimationFrame(id); clearTimeout(calm); reel.close(); io.disconnect(); ro.disconnect(); removeEventListener("scroll", wake); removeEventListener("resize", size); removeEventListener("kt:arrived", size); };
  }, [still, tall]);
  const text = "film-say absolute inset-x-0 top-0";
  return (
    <section ref={box} data-film-box aria-label={t("Introduction")} className={cx("film relative", strip && "strip", !still && "h-[250lvh] md:h-[340lvh]")}>
      <div data-stage className="film-stage sticky top-0 h-lvh min-h-[34rem] overflow-hidden">
        <div className="film-pic"><picture><source media={TALL} srcSet={asset("/scenes/bloom/tall.webp")} /><img src={asset("/scenes/bloom/wide.webp")} alt="A pink peony opening petal by petal: Korean skincare and makeup" width={1920} height={1080} fetchPriority="high" className={cx("film-first", live && "opacity-0")} /></picture>
          {!still && <canvas ref={view} aria-hidden className={cx("absolute inset-0 size-full", !live && "opacity-0")} />}{!still && <img ref={sharp} alt="A pink peony opening petal by petal: Korean skincare and makeup" aria-hidden className="film-first" style={{ opacity: 0 }} />}</div>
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
