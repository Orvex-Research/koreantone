"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cx } from "@/lib/format";
import { T, useT } from "../I18n";
import { Arrows } from "./Sections";
type Slide = { id: string; title: string; subtitle: string; cta: string; href: string; image: string | null };
export type Effect = "slide" | "fade" | "coverflow";
/** Every slide is placed by its distance from the current one, so the three effects share one track. */
const place = (d: number, effect: Effect, drag: number): React.CSSProperties => {
  const x = d + drag, far = Math.min(Math.abs(x), 2);
  if (effect === "fade") return { opacity: Math.max(0, 1 - far), transform: `scale(${1 + far * 0.05})`, zIndex: d === 0 ? 2 : 1 };
  if (effect === "coverflow") return { transform: `translateX(${x * 58}%) translateZ(${-far * 260}px) rotateY(${Math.max(-1, Math.min(1, -x)) * 38}deg)`, opacity: far >= 2 ? 0 : 1 - far * 0.35, zIndex: 10 - Math.round(far * 4) };
  return { transform: `translateX(${x * 100}%)`, opacity: Math.abs(d) > 1 ? 0 : 1, zIndex: 1 };
};
export function Slides({ items, effect = "coverflow", seconds = 6, label }: { items: Slide[]; effect?: Effect; seconds?: number; label: string }) {
  const n = items.length, [i, set] = useState(0), [drag, setDrag] = useState(0), [play, setPlay] = useState(true), [hold, setHold] = useState(false), [seen, setSeen] = useState(false), ref = useRef<HTMLElement>(null), from = useRef<{ x: number; y: number; w: number; on: boolean } | null>(null), moved = useRef(false), t = useT();
  const go = (d: number) => set((x) => (x + d + n) % n);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.4 }); io.observe(ref.current!); return () => io.disconnect(); }, []);
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlay(false); }, []);
  useEffect(() => { if (!play || hold || !seen || n < 2) return; const k = setTimeout(() => set((x) => (x + 1) % n), seconds * 1000); return () => clearTimeout(k); }, [play, hold, seen, i, n, seconds]);
  const end = () => { if (!from.current) return; if (from.current.on) { if (Math.abs(drag) > 0.12) go(drag > 0 ? -1 : 1); } from.current = null; setDrag(0); if (matchMedia("(hover: none)").matches) setHold(false); };
  return (
    <section ref={ref} aria-roledescription="carousel" aria-label={t(label)} className={cx("overflow-hidden py-10 md:py-16", effect === "coverflow" ? "" : "shell")} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className={cx("relative touch-pan-y select-none", effect === "coverflow" ? "mx-auto w-[min(82vw,62rem)]" : "overflow-hidden rounded-[32px]")} style={effect === "coverflow" ? { perspective: 1400 } : undefined}
        onPointerDown={(e) => { if (n < 2 || (e.target as HTMLElement).closest("button")) return; moved.current = false; from.current = { x: e.clientX, y: e.clientY, w: e.currentTarget.clientWidth, on: false }; }}
        onPointerMove={(e) => { const f = from.current; if (!f) return; const dx = e.clientX - f.x; if (!f.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - f.y)) return; f.on = true; moved.current = true; setHold(true); e.currentTarget.setPointerCapture(e.pointerId); } setDrag(Math.max(-1, Math.min(1, dx / f.w))); }}
        onPointerUp={end} onPointerCancel={end} onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } }} onDragStart={(e) => e.preventDefault()}>
        <div className="relative aspect-4/5 sm:aspect-16/9" style={{ transformStyle: "preserve-3d" }}>
          {items.map((b, k) => { let d = k - i; if (d > n / 2) d -= n; if (d < -n / 2) d += n; const on = d === 0; return (
            <div key={b.id} role="group" aria-roledescription="slide" aria-label={t("{a} of {b}", { a: k + 1, b: n })} aria-hidden={!on} inert={!on} className={cx("absolute inset-0 grid overflow-hidden bg-blush sm:grid-rows-1", b.image ? "grid-rows-[1fr_1fr] sm:grid-cols-[1fr_1.35fr]" : "place-items-center", effect === "coverflow" && "rounded-[32px] shadow-soft", !drag && "transition-[transform,opacity] duration-[950ms] ease-silk")} style={place(d, effect, drag)}>
              <div className={cx("order-2 flex flex-col items-start justify-center gap-3 p-6 pb-20 transition duration-700 sm:order-1 sm:p-10 sm:pb-20 lg:px-14", on ? "translate-y-0 opacity-100 delay-300" : "translate-y-6 opacity-0")}><p className="font-serif text-[clamp(1.7rem,3.2vw,3.2rem)] font-light leading-[1.05] tracking-[-0.035em]"><T>{b.title}</T></p>{b.subtitle && <p className="max-w-sm text-smoke sm:text-lg"><T>{b.subtitle}</T></p>}{b.cta && <Link href={b.href} className="btn btn-ink mt-2 sm:mt-4"><T>{b.cta}</T></Link>}</div>
              {b.image && <div className="relative order-1 overflow-hidden sm:order-2"><Image src={b.image} alt={b.title ?? ""} fill sizes="(min-width: 640px) 55vw, 94vw" loading={Math.abs(d) < 2 ? "eager" : "lazy"} fetchPriority="low" className={cx("object-cover transition-transform duration-[7000ms] ease-out", on && "motion-safe:scale-[1.06]")} /></div>}
            </div>); })}
        </div>
        {n > 1 && <div className="absolute inset-x-5 bottom-5 z-20 flex items-center justify-between gap-3 sm:inset-x-10"><div className="flex">{items.map((b, k) => <button key={b.id} type="button" aria-label={t("{a} of {b}", { a: k + 1, b: n })} aria-current={k === i} onClick={() => set(k)} className="grid h-11 w-8 place-items-center"><span className={cx("h-1 rounded-full bg-ink transition-all duration-500", k === i ? "w-7" : "w-3 opacity-30")} /></button>)}</div><div className="flex items-center gap-2"><button type="button" className="hidden size-12 place-items-center rounded-full bg-white/80 backdrop-blur sm:grid" aria-label={t(play ? "Pause slideshow" : "Play slideshow")} onClick={() => setPlay(!play)}>{play ? <Pause size={16} /> : <Play size={16} />}</button><Arrows prev={() => go(-1)} next={() => go(1)} /></div></div>}
      </div>
    </section>
  );
}
