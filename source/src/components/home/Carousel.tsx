"use client";
import { T, useT } from "@/components/I18n";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import type { ProductCard as P } from "@/lib/catalog";
import { useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import { addToBag, Price } from "../store/ProductCard";
import { HoverZoom, Lightbox } from "../store/Gallery";
import { Reveal } from "./anim";
import { Arrows } from "./Sections";

export function Carousel({ title, items }: { title?: string; items: P[] }) {
  const t = useT();
  const [[i, dir], set] = useState<[number, number]>([0, 1]), [img, setImg] = useState(0), [full, setFull] = useState<number | null>(null);
  const [play, setPlay] = useState(true), [hover, setHover] = useState(false), [seen, setSeen] = useState(false), ref = useRef<HTMLElement>(null), still = useReducedMotion();
  const n = items.length, go = (d: number) => { setImg(0); set(([x]) => [(x + d + n) % n, d]); };
  useEffect(() => { const io = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.4 }); io.observe(ref.current!); return () => io.disconnect(); }, []);
  const running = play && !hover && seen && full === null && !still && n > 1;
  useEffect(() => { if (!running) return; const t = setTimeout(() => go(1), 5200); return () => clearTimeout(t); }, [running, i]); // eslint-disable-line
  const p = items[i];
  if (!p) return null;
  return (
    <section ref={ref} aria-roledescription="carousel" aria-label={title || "Featured products"} className="py-14 md:py-20" onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      {title && <div className="shell mb-7 md:mb-10"><Reveal text={title} className="display-lg" /></div>}
      <div data-card className="relative h-[39rem] max-h-[92svh] min-h-[34rem] overflow-hidden bg-ivory md:mx-[clamp(1.15rem,4vw,4rem)] md:h-[40rem] md:rounded-[40px] 2xl:mx-auto 2xl:max-w-[88rem]">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div key={p.id} custom={dir} variants={{ in: (d: number) => ({ x: `${d * 60}%`, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: `${d * -40}%`, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={{ duration: still ? 0 : 0.95, ease: [0.22, 1, 0.36, 1] }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.35} dragDirectionLock onDragEnd={(_, d) => { if (Math.abs(d.offset.x) > 80 || Math.abs(d.velocity.x) > 500) go(d.offset.x > 0 ? -1 : 1); }}
            className="absolute inset-0 grid touch-pan-y grid-rows-[1.25fr_auto] md:grid-cols-[1.15fr_1fr] md:grid-rows-1">
            <div className="relative overflow-hidden">{p.images[img] && <HoverZoom img={p.images[img]} sizes="(min-width: 768px) 55vw, 100vw" onOpen={() => setFull(img)} />}</div>
            <div className="flex flex-col justify-center gap-4 px-6 pb-24 pt-6 md:px-16 md:pb-28">
              <p className="text-smoke">{p.brand}</p><h3 className="display-md"><Link href={`/product/${p.slug}`}>{p.name}</Link></h3><p className="hidden text-lg text-smoke sm:block">{p.tagline}</p>
              <Price price={p.price} now={p.now} className="text-lg" />
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <button className="btn btn-ink" disabled={!p.variants.some((v) => v.stock > 0)} onClick={() => { const ui = useUi.getState(); if (p.variants.length > 1) return ui.set({ quick: p.slug }); addToBag(p, p.variants[0]!); ui.set({ bag: true }); }}><T>Add to bag</T></button>
                <div className="flex gap-2">{p.images.map((m, k) => <button key={m.url} aria-label={`Image ${k + 1} of ${p.name}`} aria-pressed={k === img} onClick={() => setImg(k)} className={cx("relative size-12 overflow-hidden rounded-xl ring-offset-2 transition", k === img ? "ring-1 ring-ink" : "opacity-60 hover:opacity-100")}><Image src={m.url} alt={p.name} fill sizes="48px" className="object-cover" /></button>)}</div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2 md:right-16"><button className="grid size-12 place-items-center rounded-full bg-white/80 backdrop-blur" aria-label={play ? t("Pause slideshow") : t("Play slideshow")} onClick={() => setPlay(!play)}>{play ? <Pause size={16} /> : <Play size={16} />}</button><Arrows prev={() => go(-1)} next={() => go(1)} /></div>
        <p className="absolute bottom-10 left-6 z-10 text-sm tabular-nums text-smoke md:left-auto md:right-72" aria-live="polite"><T v={{ a: i + 1, b: n }}>{"{a} of {b}"}</T></p>
      </div>
      <Lightbox images={p.images} index={full} onClose={() => setFull(null)} onIndex={setFull} />
    </section>
  );
}
