"use client";
import { T, useT } from "@/components/I18n";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, MoveHorizontal, Pause, Play } from "lucide-react";
import type { ProductCard as P } from "@/lib/catalog";
import { cx, taka } from "@/lib/format";
import { Safe3D } from "../three/Safe3D";
import { Magnetic } from "../ui";
import { drifts, Fade, Reveal, useScene } from "./anim";

const Viewer3D = dynamic(() => import("../three/Viewer3D"), { ssr: false });
type Copy = { title: string; body?: string; ctaLabel?: string; ctaHref?: string | null };
const Cta = ({ c, className }: { c: Copy; className?: string }) => (c.ctaLabel && c.ctaHref ? <Magnetic className={className}><Link href={c.ctaHref} className="btn btn-ink"><T>{c.ctaLabel}</T></Link></Magnetic> : null);

/** Words and picture sit side by side, so nothing is ever drawn over the product, whatever photo the admin chooses. */
export function Story({ c }: { c: Copy & { image?: string | null } }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (el, wide) => {
    const img = el.querySelector("[data-img]"); if (!img) return; void wide;
    if (drifts()) gsap.fromTo(img, { scale: 1.18, yPercent: -5 }, { scale: 1.03, yPercent: 3, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.4 } });
  });
  return (
    <section ref={ref} className="shell py-5 md:py-8">
      <div className={cx("grid overflow-hidden rounded-[28px] bg-blush md:rounded-[40px]", c.image && "lg:min-h-[40rem] lg:grid-cols-[1fr_1.1fr]")}>
        <div className={cx("flex flex-col justify-center px-6 py-11 sm:px-10 lg:px-16 lg:py-20", c.image ? "items-start" : "items-center text-center lg:py-28")}><Reveal text={c.title} className="font-serif text-[clamp(2.5rem,5vw,5.2rem)] font-light leading-[1] tracking-[-0.045em]" />{c.body && <Fade className="mt-5 max-w-md text-lg leading-relaxed text-smoke lg:mt-8"><T>{c.body}</T></Fade>}<Cta c={c} className="mt-7 lg:mt-10" /></div>
        {c.image && <div className="relative aspect-square overflow-hidden sm:aspect-4/3 lg:aspect-auto"><Image data-img src={c.image} alt={c.title ?? ""} fill sizes="(min-width: 1024px) 54vw, 100vw" className="object-cover" /></div>}
      </div>
    </section>
  );
}

export function VideoBlock({ c }: { c: Copy & { video?: string | null; image?: string | null; size?: string | null; sound?: boolean } }) {
  const ref = useRef<HTMLVideoElement>(null), box = useRef<HTMLElement>(null), [on, setOn] = useState(false), t = useT(), full = c.size !== "card";
  // Plays only while it can be seen, and never by itself for people who asked for less motion.
  useEffect(() => {
    const v = ref.current;
    if (!v || c.sound || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) void v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [c.sound, c.video]);
  if (!c.video) return null;
  return (
    <section ref={box} className={full ? "py-5 md:py-8" : "shell py-5 md:py-8"}>
      <div className={cx("keep group relative isolate overflow-hidden bg-ink", full ? "h-[74svh] min-h-[26rem] md:h-[88svh]" : "aspect-4/5 rounded-[28px] sm:aspect-video md:rounded-[40px]")}>
        <video ref={ref} src={c.video} poster={c.image ?? undefined} muted={!c.sound} loop={!c.sound} playsInline preload={c.image ? "none" : "metadata"} onPlay={() => setOn(true)} onPause={() => setOn(false)} className="absolute inset-0 -z-20 size-full object-cover" />
        {(c.title || c.body || c.ctaLabel) && <><span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/20 to-transparent" /><div className="shell absolute inset-x-0 bottom-0 flex flex-col items-start gap-4 pb-8 pr-24 text-white md:pb-14 md:pr-40">{c.title && <Reveal text={c.title} className="display-lg" />}{c.body && <p className="max-w-md text-lg text-white/80"><T>{c.body}</T></p>}{c.ctaLabel && c.ctaHref && <Link href={c.ctaHref} className="btn mt-1 bg-white text-ink"><T>{c.ctaLabel}</T></Link>}</div></>}
        <button type="button" aria-label={t(on ? "Pause video" : "Play video")} onClick={() => { const v = ref.current!; if (v.paused) void v.play(); else v.pause(); }} className="absolute bottom-8 right-5 grid size-13 place-items-center rounded-full bg-white/90 text-ink backdrop-blur transition hover:scale-105 md:bottom-14 md:right-14">{on ? <Pause size={20} /> : <Play size={20} className="translate-x-0.5" />}</button>
      </div>
    </section>
  );
}

export type ViewerItem = Pick<P, "id" | "slug" | "name" | "now" | "images" | "model"> & { spots?: { title: string; text: string }[] };
export type Ing = { name: string; korean: string; slug: string; description: string; image: string | null };
export function Ingredients({ c, items }: { c: Copy; items: Ing[] }) {
  const [at, setAt] = useState(0);
  if (!items.length) return null;
  return (
    <section className="py-12 md:py-20">
      <div className="shell mb-7 grid items-end gap-4 md:mb-10 md:grid-cols-[2.2fr_1fr] md:gap-10"><Reveal text={c.title} className="display-lg" />{c.body && <Fade className="text-lg leading-relaxed text-smoke"><T>{c.body}</T></Fade>}</div>
      <ul className="no-bar flex snap-x snap-mandatory scroll-px-[1.15rem] gap-3 overflow-x-auto px-[1.15rem] md:hidden">{items.map((x) => <li key={x.slug} className="w-[68vw] max-w-72 shrink-0 snap-start"><Link href={`/ingredient/${x.slug}`} className="relative block aspect-4/5 overflow-hidden rounded-[26px] bg-blush text-white">{x.image && <Image src={x.image} alt={x.name} fill sizes="68vw" className="object-cover" />}<span className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" /><span className="absolute inset-x-5 bottom-5"><span lang="ko" className="block text-sm text-white/75">{x.korean}</span><span className="block font-serif text-[1.7rem] font-light leading-tight tracking-tight"><T>{x.name}</T></span><span className="mt-1.5 line-clamp-3 block text-[0.92rem] leading-snug text-white/85"><T>{x.description}</T></span></span></Link></li>)}</ul>
      <ul className="shell hidden h-[34rem] gap-2.5 md:flex lg:gap-3.5">{items.map((x, i) => { const on = i === at; return (
        <li key={x.slug} className="min-w-0 transition-[flex-grow] duration-700 ease-silk" style={{ flexGrow: on ? 5.2 : 1, flexBasis: 0 }} onMouseEnter={() => setAt(i)}>
          <Link href={`/ingredient/${x.slug}`} onFocus={() => setAt(i)} className="relative block h-full overflow-hidden rounded-[28px] bg-blush text-white">
            {x.image && <Image src={x.image} alt={x.name} fill sizes="42vw" className={cx("object-cover transition-transform duration-[1200ms] ease-silk", on ? "scale-100" : "scale-125")} />}
            <span className={cx("absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent transition-opacity duration-500", on ? "opacity-100" : "opacity-75")} />
            <span className={cx("absolute bottom-7 left-1/2 origin-left -rotate-90 whitespace-nowrap font-serif text-xl tracking-tight transition-opacity duration-300 lg:text-2xl", on ? "opacity-0" : "opacity-100 delay-200")}><T>{x.name}</T></span>
            <span aria-hidden={!on} className={cx("absolute bottom-8 left-8 w-[min(22rem,34vw)] transition duration-500 ease-silk", on ? "translate-y-0 opacity-100 delay-200" : "translate-y-5 opacity-0")}><span lang="ko" className="block text-white/75">{x.korean}</span><span className="display-md block"><T>{x.name}</T></span><span className="mt-2.5 block leading-relaxed text-white/85"><T>{x.description}</T></span></span>
          </Link>
        </li>); })}</ul>
    </section>
  );
}

export function Glow({ c }: { c: Copy & { before?: string | null; after?: string | null; beforeLabel?: string; afterLabel?: string; note?: string } }) {
  const t = useT();
  const [x, setX] = useState(50), ref = useRef<HTMLElement>(null);
  useScene(ref, (el) => {
    const o = { v: 88 };
    gsap.to(o, { v: 46, duration: 1.8, ease: "power3.inOut", onUpdate: () => setX(o.v), scrollTrigger: { trigger: el.querySelector("[data-cmp]"), start: "top 60%" } });
  });
  if (!c.before || !c.after) return null;
  return (
    <section ref={ref} className="shell py-12 md:py-20">
      <div className="mb-12 grid items-end gap-6 md:grid-cols-[1.6fr_1fr] md:gap-16"><Reveal text={c.title} className="display-lg" /><Fade className="text-lg leading-relaxed text-smoke"><T>{c.body ?? ""}</T></Fade></div>
      <div data-cmp className="relative aspect-4/5 overflow-hidden rounded-[28px] sm:aspect-video md:aspect-21/9 md:rounded-[40px]">
        <Image src={c.after} alt={`${c.title ?? ""}: after`} fill sizes="94vw" className="object-cover" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><Image src={c.before} alt={`${c.title ?? ""}: before`} fill sizes="94vw" className="object-cover" /></div>
        <span className="pointer-events-none absolute bottom-5 left-5 rounded-full bg-white/75 px-4 py-2 text-sm font-medium backdrop-blur transition-opacity" style={{ opacity: x > 14 ? 1 : 0 }}><T>{c.beforeLabel || "Before"}</T></span>
        <span className="pointer-events-none absolute bottom-5 right-5 rounded-full bg-white/75 px-4 py-2 text-sm font-medium backdrop-blur transition-opacity" style={{ opacity: x < 86 ? 1 : 0 }}><T>{c.afterLabel || "After"}</T></span>
        <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label={t("Compare before and after")} data-cursor className="peer absolute inset-0 z-10 size-full cursor-ew-resize touch-pan-y opacity-0" />
        <span className="pointer-events-none absolute inset-y-0 w-px bg-white peer-focus-visible:w-1" style={{ left: `${x}%` }}><span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-soft"><MoveHorizontal size={20} /></span></span>
      </div>
      {c.note && <p className="mt-4 text-sm text-smoke"><T>{c.note}</T></p>}
    </section>
  );
}

export function Gallery({ c, items }: { c: Copy; items: P[] }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (el, wide) => {
    if (!wide) return;
    const track = el.querySelector<HTMLElement>("[data-row]")!, dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const move = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: el, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1 } });
    el.querySelectorAll("[data-par]").forEach((i) => gsap.fromTo(i, { xPercent: -9 }, { xPercent: 9, ease: "none", scrollTrigger: { trigger: i.parentElement, containerAnimation: move, start: "left right", end: "right left", scrub: true } }));
  }, [items.length]);
  return (
    <section ref={ref} className="overflow-hidden bg-blush py-12 lg:h-svh lg:min-h-[40rem] lg:py-0">
      <div data-row className="no-bar flex snap-x snap-mandatory scroll-px-5 items-center gap-5 overflow-x-auto px-5 lg:h-full lg:w-max lg:snap-none lg:gap-10 lg:overflow-visible lg:px-16">
        <div className="w-[62vw] shrink-0 snap-start self-center sm:w-[24rem] lg:w-max lg:pr-10"><Reveal text={c.title} className="display-lg" />{c.body && <p className="mt-6 max-w-sm text-lg leading-relaxed text-smoke"><T>{c.body}</T></p>}<Cta c={c} className="mt-8" /></div>
        {items.map((p, i) => (
          <Link key={p.id} data-card href={`/product/${p.slug}`} className={cx("group block w-[64vw] shrink-0 snap-start sm:w-[20rem]", i % 3 === 0 ? "lg:w-[27rem]" : i % 3 === 1 ? "lg:w-[20rem] lg:self-end lg:pb-[9svh]" : "lg:w-[20rem] lg:self-start lg:pt-[13svh]")}>
            <div className="relative aspect-4/5 max-h-[64svh] w-full overflow-hidden rounded-[26px] bg-white/50">{p.images[0] && <Image data-par src={p.images[i % 3 === 0 && p.images[1] ? 1 : 0]!.url} alt={p.name} fill sizes="(min-width: 1024px) 27rem, 70vw" className="scale-[1.2] object-cover" />}</div>
            <p className="mt-4 flex justify-between gap-4 font-serif text-lg leading-snug tracking-tight"><span>{p.name}</span><span className="shrink-0 font-sans text-[0.95rem] font-semibold">{taka(p.now)}</span></p><p className="text-sm text-smoke">{p.tagline}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Detail({ c }: { c: Copy & { image?: string | null; image2?: string | null; image3?: string | null } }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (el) => { if (drifts()) el.querySelectorAll("img").forEach((img) => gsap.fromTo(img, { yPercent: -5, scale: 1.16 }, { yPercent: 5, scale: 1.16, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } })); });
  const pic = (src: string | null | undefined, cls: string, sizes: string) => src && <div className={cx("relative overflow-hidden rounded-[24px] md:rounded-[32px]", cls)}><Image src={src} alt={c.title ?? ""} fill sizes={sizes} className="object-cover" /></div>;
  return (
    <section ref={ref} className="shell py-5 md:py-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-5">
        {pic(c.image, "col-span-2 aspect-4/3 md:col-span-7 md:row-span-2 md:aspect-auto md:min-h-[40rem]", "(min-width: 768px) 58vw, 94vw")}
        <div className={cx("lacquer col-span-2 flex rounded-[24px] p-7 text-white md:rounded-[32px] md:p-10 lg:p-12", !c.image && !c.image2 && !c.image3 ? "flex-col gap-6 md:col-span-12 md:flex-row md:items-end md:justify-between lg:p-16" : cx("flex-col justify-between gap-8", c.image ? "md:col-span-5" : "md:col-span-12 lg:col-span-7"))}><Reveal text={c.title} className="display-md text-gold-soft" /><p className="max-w-sm text-lg leading-relaxed text-white/80"><T>{c.body ?? ""}</T></p></div>
        {pic(c.image2, "aspect-square md:col-span-2 md:aspect-auto lg:col-span-2", "(min-width: 768px) 18vw, 46vw")}
        {pic(c.image3, "aspect-square md:col-span-3 md:aspect-auto lg:col-span-3", "(min-width: 768px) 26vw, 46vw")}
      </div>
    </section>
  );
}

const spotsFor = (p: ViewerItem) => p.spots ?? [];
export function Viewer({ c, items }: { c: Copy; items: ViewerItem[] }) {
  const t = useT();
  const [i, setI] = useState(0), ref = useRef<HTMLElement>(null), scroll = useRef(0), p = items[i];
  useScene(ref, (el) => { ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onUpdate: (s) => { scroll.current = s.progress - 0.5; } }); });
  if (!p) return null;
  return (
    <section ref={ref} className="shell py-5 md:py-8">
      <div className="overflow-hidden rounded-[28px] bg-blush md:rounded-[40px] lg:grid lg:grid-cols-[1fr_1.35fr]">
        <div className="flex flex-col justify-center px-6 pt-10 sm:px-10 lg:px-16 lg:py-16"><Reveal text={c.title} className="display-lg" /><p className="mt-4 max-w-md text-lg leading-relaxed text-smoke lg:mt-6"><T>{c.body ?? ""}</T></p>
          <div className="no-bar -mx-6 mt-6 flex gap-2 overflow-x-auto px-6 pb-5 lg:mx-0 lg:pb-0 lg:mt-10 lg:flex-col lg:items-start lg:overflow-visible lg:px-0" role="group" aria-label={t("Choose a product")}>{items.map((x, k) => <button key={x.id} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={cx("flex min-h-11 shrink-0 items-center gap-3 rounded-full px-5 text-sm font-medium transition lg:text-base", k === i ? "bg-ink text-white" : "bg-white/55 hover:bg-white")}>{x.name}</button>)}</div>
          {p.slug && <Link href={`/product/${p.slug}`} className="link mt-6 hidden self-start font-semibold lg:inline-block"><T v={{ price: taka(p.now) }}>{"{price}, view product"}</T></Link>}
        </div>
        <Safe3D className="relative h-[56svh] min-h-[24rem] overflow-hidden lg:h-[44rem]" fallback={p.model.poster && !p.slug ? <Image src={p.model.poster} alt={p.name} fill sizes="94vw" className="object-contain" /> : p.images[0] ? <Image src={p.images[0].url} alt={p.name} fill sizes="(min-width: 1024px) 56vw, 94vw" className="object-cover" /> : null}>
          <Viewer3D model={p.model} spots={spotsFor(p)} scroll={scroll} className="size-full" />
        </Safe3D>
        {p.slug && <p className="px-6 pb-7 pt-4 sm:px-10 lg:hidden"><Link href={`/product/${p.slug}`} className="link font-semibold"><T v={{ price: taka(p.now) }}>{"{price}, view product"}</T></Link></p>}
      </div>
    </section>
  );
}

export function Collections({ c, items }: { c: Copy; items: { name: string; slug: string; description: string; image: string | null }[] }) {
  if (!items.length) return null;
  return (
    <section className="shell py-12 md:py-20">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6"><Reveal text={c.title} className="display-lg" /><Link href="/collections" className="link font-semibold"><T>All collections</T></Link></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-12 lg:gap-6">
        {items.map((x, i) => (
          <Link key={x.slug} href={`/category/${x.slug}`} className={cx("group relative aspect-4/5 overflow-hidden rounded-[24px] bg-ivory lg:aspect-auto lg:h-[27rem] lg:rounded-[28px]", items.length % 2 === 1 && i === items.length - 1 && "col-span-2 aspect-video", span(i, items.length))}>
            {x.image && <Image src={x.image} alt={x.name} fill sizes="(min-width: 1024px) 55vw, 48vw" className="object-cover transition duration-[1400ms] ease-silk group-hover:scale-105" />}
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t from-white/85 via-white/45 to-transparent p-4 pt-16 lg:p-6 lg:pt-24"><span className="min-w-0"><span className="block font-serif text-xl font-light tracking-tight lg:text-3xl"><T>{x.name}</T></span><span className="mt-1 hidden text-[0.95rem] text-ink/75 lg:block"><T>{x.description}</T></span></span><span className="hidden size-12 shrink-0 place-items-center rounded-full bg-white transition duration-500 group-hover:bg-ink group-hover:text-white sm:grid"><ArrowRight size={18} /></span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
/** Wide and narrow tiles take turns, and the last row is filled whatever the number. */
const span = (i: number, n: number) => (n === 1 ? "lg:col-span-12" : n === 3 || (n % 2 === 1 && i >= n - 3) ? "lg:col-span-4" : [0, 3].includes(i % 4) ? "lg:col-span-7" : "lg:col-span-5");
export function Banners({ items }: { items: { id: string; title: string; subtitle: string; cta: string; href: string; image: string | null }[] }) {
  if (!items.length) return null;
  return (
    <section className="shell grid gap-5 py-5 md:py-8">
      {items.map((b) => (
        <Link key={b.id} href={b.href} className="keep group relative isolate flex min-h-[24rem] items-end overflow-hidden rounded-[28px] md:rounded-[40px] bg-blush p-7 md:min-h-[32rem] md:items-center md:p-16">
          {b.image && <Image src={b.image} alt={b.title ?? ""} fill sizes="94vw" className="-z-10 object-cover transition duration-[1600ms] ease-silk group-hover:scale-[1.04]" />}
          <span className="absolute inset-0 -z-10 bg-linear-to-t from-ink/90 via-ink/50 to-ink/5 md:from-ink/70 md:via-ink/25 md:bg-linear-to-r" />
          <span className="max-w-lg text-white"><span className="display-md block"><T>{b.title}</T></span>{b.subtitle && <span className="mt-3 block text-lg text-white/85"><T>{b.subtitle}</T></span>}{b.cta && <span className="btn mt-7 bg-white text-ink"><T>{b.cta}</T></span>}</span>
        </Link>
      ))}
    </section>
  );
}
export function Editorial({ c }: { c: Copy & { image?: string | null; side?: string | null } }) {
  return (
    <section className="shell grid items-center gap-10 py-24 md:grid-cols-2 md:gap-20 md:py-36">
      {c.image && <div className={cx("relative aspect-4/5 overflow-hidden rounded-[28px]", c.side === "right" && "md:order-2")}><Image src={c.image} alt={c.title ?? ""} fill sizes="(min-width: 768px) 46vw, 94vw" className="object-cover" /></div>}
      <div><Reveal text={c.title} className="display-md" />{c.body && <Fade className="mt-6 max-w-lg text-lg leading-relaxed text-smoke"><T>{c.body ?? ""}</T></Fade>}<Cta c={c} className="mt-9" /></div>
    </section>
  );
}
export function Arrows({ prev, next, className }: { prev: () => void; next: () => void; className?: string }) {
  const t = useT();
  const b = "grid size-12 place-items-center rounded-full bg-white/80 backdrop-blur transition hover:bg-ink hover:text-white";
  return <div className={cx("flex gap-2", className)}><button type="button" aria-label={t("Previous")} className={b} onClick={prev}><ArrowLeft size={18} /></button><button type="button" aria-label={t("Next")} className={b} onClick={next}><ArrowRight size={18} /></button></div>;
}
