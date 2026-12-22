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
import { Fade, Reveal, useScene } from "./anim";

const Viewer3D = dynamic(() => import("../three/Viewer3D"), { ssr: false });
type Copy = { title: string; body?: string; ctaLabel?: string; ctaHref?: string | null };
const Cta = ({ c, className }: { c: Copy; className?: string }) => (c.ctaLabel && c.ctaHref ? <Magnetic className={className}><Link href={c.ctaHref} className="btn btn-ink"><T>{c.ctaLabel}</T></Link></Magnetic> : null);

/** Words and picture sit side by side, so nothing is ever drawn over the product, whatever photo the admin chooses. */
export function Story({ c }: { c: Copy & { image?: string | null } }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (el, wide) => {
    const pic = el.querySelector("[data-frame]"), img = el.querySelector("[data-img]");
    if (!pic) return;
    gsap.fromTo(pic, { clipPath: wide ? "inset(9% 0% 9% 14% round 40px)" : "inset(5% 5% 5% 5% round 32px)" }, { clipPath: "inset(0% 0% 0% 0% round 32px)", ease: "none", scrollTrigger: { trigger: pic, start: "top 92%", end: "top 22%", scrub: 0.4 } });
    gsap.fromTo(img, { scale: 1.16, yPercent: -4 }, { scale: 1.02, yPercent: 3, ease: "none", scrollTrigger: { trigger: pic, start: "top bottom", end: "bottom top", scrub: 0.4 } });
  });
  return (
    <section ref={ref} className="shell grid items-center gap-8 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16 xl:gap-24">
      <div className="lg:py-16"><Reveal text={c.title} className="font-serif text-[clamp(2.7rem,5.7vw,6.2rem)] font-light leading-[0.99] tracking-[-0.045em]" />{c.body && <Fade className="mt-7 max-w-md text-lg leading-relaxed text-smoke lg:mt-9"><T>{c.body}</T></Fade>}<Cta c={c} className="mt-9" /></div>
      {c.image && <div data-frame className="relative aspect-4/5 overflow-hidden rounded-[32px] bg-blush sm:aspect-4/3 lg:aspect-auto lg:h-[82svh] lg:min-h-[34rem]"><Image data-img src={c.image} alt="" fill sizes="(min-width: 1024px) 54vw, 94vw" className="object-cover" /></div>}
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
    <section ref={box} className={full ? "py-10" : "shell py-16 md:py-24"}>
      <div className={cx("keep group relative isolate overflow-hidden bg-ink", full ? "h-[52svh] min-h-[20rem] md:h-[80svh] md:min-h-[28rem]" : "aspect-4/5 rounded-[32px] sm:aspect-video")}>
        <video ref={ref} src={c.video} poster={c.image ?? undefined} muted={!c.sound} loop={!c.sound} playsInline preload={c.image ? "none" : "metadata"} onPlay={() => setOn(true)} onPause={() => setOn(false)} className="absolute inset-0 -z-10 size-full object-cover" />
        <button type="button" aria-label={t(on ? "Pause video" : "Play video")} onClick={() => { const v = ref.current!; if (v.paused) void v.play(); else v.pause(); }} className="absolute bottom-6 right-6 grid size-14 place-items-center rounded-full bg-white/90 text-ink backdrop-blur transition hover:scale-105 md:bottom-12 md:right-12">{on ? <Pause size={20} /> : <Play size={20} className="translate-x-0.5" />}</button>
      </div>
      {(c.title || c.body || c.ctaLabel) && <div className={cx("mt-8 grid items-end gap-6 md:grid-cols-[1.3fr_1fr] md:gap-12", full && "shell")}>{c.title && <Reveal text={c.title} className="display-md" />}<div>{c.body && <p className="max-w-md text-lg text-smoke"><T>{c.body}</T></p>}<Cta c={c} className="mt-6" /></div></div>}
    </section>
  );
}

export type ViewerItem = Pick<P, "id" | "slug" | "name" | "now" | "images" | "model"> & { spots?: { title: string; text: string }[] };
export type Ing = { name: string; korean: string; slug: string; description: string; image: string | null };
export function Ingredients({ c, items }: { c: Copy; items: Ing[] }) {
  const ref = useRef<HTMLElement>(null), trig = useRef<ScrollTrigger | null>(null), [at, setAt] = useState(0);
  useScene(ref, (el) => {
    trig.current = ScrollTrigger.create({ trigger: el.querySelector("[data-track]"), start: "top top", end: "bottom bottom", onUpdate: (s) => setAt(Math.min(items.length - 1, Math.floor(s.progress * items.length))) });
    return () => { trig.current = null; };
  }, [items.length]);
  const go = (i: number) => { setAt(i); const t = trig.current; if (t) scrollTo({ top: t.start + ((i + 0.5) / items.length) * (t.end - t.start), behavior: "smooth" }); };
  if (!items.length) return null;
  const a = items[at]!;
  return (
    <section ref={ref} className="bg-ivory">
      <div className="shell pb-6 pt-14 md:pb-0 md:pt-24"><Reveal text={c.title} className="display-lg" />{c.body && <Fade className="mt-7 max-w-lg text-lg leading-relaxed text-smoke"><T>{c.body ?? ""}</T></Fade>}</div>
      <ul className="no-bar flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-14 md:hidden">{items.map((x) => <li key={x.slug} className="w-[66vw] max-w-72 shrink-0 snap-start"><Link href={`/ingredient/${x.slug}`} className="block"><span className="relative block aspect-4/5 overflow-hidden rounded-[24px] bg-blush">{x.image && <Image src={x.image} alt="" fill sizes="66vw" className="object-cover" />}</span><span className="mt-3.5 block font-serif text-2xl font-light tracking-tight"><T>{x.name}</T> <span lang="ko" className="text-sm text-clay-deep">{x.korean}</span></span><span className="mt-1 line-clamp-3 block text-[0.95rem] leading-relaxed text-smoke"><T>{x.description}</T></span></Link></li>)}</ul>
      <div data-track className="relative hidden md:block" style={{ height: `${100 + items.length * 16}svh` }}>
        <div className="shell sticky top-0 grid h-svh min-h-[36rem] content-center gap-x-16 gap-y-6 py-20 md:grid-cols-[1fr_minmax(0,0.85fr)] md:items-center">
          <ol className="order-2 hidden md:order-1 md:block">
            {items.map((x, i) => (
              <li key={x.slug}><button type="button" aria-current={i === at} onClick={() => go(i)} className={cx("group flex w-full items-baseline gap-5 py-[0.7svh] text-left font-serif text-[clamp(1.6rem,min(4.2vw,6.6svh),4.1rem)] font-light leading-[1.12] tracking-[-0.04em] transition duration-700 ease-silk", i === at ? "translate-x-0 text-ink" : "-translate-x-0 text-ink/22 hover:text-ink/55")}>{x.name}<span lang="ko" className={cx("text-base tracking-normal text-clay-deep transition-opacity duration-500", i === at ? "opacity-100" : "opacity-0")}>{x.korean}</span></button></li>
            ))}
          </ol>
          <div className="order-1 md:order-2">
            <div className="relative h-[46svh] overflow-hidden rounded-[28px] md:h-[58svh]">
              {items.map((x, i) => x.image && <Image key={x.slug} src={x.image} alt="" fill sizes="(min-width: 768px) 42vw, 92vw" className={cx("object-cover transition duration-[900ms] ease-silk", i === at ? "scale-100 opacity-100" : "scale-110 opacity-0")} />)}
            </div>
            <div className="mt-5 min-h-32" aria-live="off"><p className="font-serif text-3xl font-light tracking-tight md:hidden">{a.name} <span lang="ko" className="text-base text-clay-deep">{a.korean}</span></p><p key={at} className="page-in mt-2 max-w-md leading-relaxed text-smoke md:text-lg"><T>{a.description}</T></p></div>
            <div className="flex gap-1.5 md:hidden">{items.map((x, i) => <button key={x.slug} aria-label={x.name} onClick={() => go(i)} className="grid h-9 flex-1 place-items-center"><span className={cx("h-0.5 w-full rounded-full transition-colors", i <= at ? "bg-ink" : "bg-ink/15")} /></button>)}</div>
          </div>
        </div>
      </div>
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
    <section ref={ref} className="shell py-14 md:py-24">
      <div className="mb-12 grid items-end gap-6 md:grid-cols-[1.6fr_1fr] md:gap-16"><Reveal text={c.title} className="display-lg" /><Fade className="text-lg leading-relaxed text-smoke"><T>{c.body ?? ""}</T></Fade></div>
      <div data-cmp className="relative aspect-4/5 overflow-hidden rounded-[28px] sm:aspect-video md:aspect-21/9">
        <Image src={c.after} alt="" fill sizes="94vw" className="object-cover" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><Image src={c.before} alt="" fill sizes="94vw" className="object-cover" /></div>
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
    <section ref={ref} className="overflow-hidden bg-blush py-24 lg:h-svh lg:min-h-[40rem] lg:py-0">
      <div data-row className="no-bar flex snap-x snap-mandatory scroll-px-5 items-center gap-5 overflow-x-auto px-5 lg:h-full lg:w-max lg:snap-none lg:gap-10 lg:overflow-visible lg:px-16">
        <div className="w-[82vw] shrink-0 snap-start sm:w-[24rem] lg:w-max lg:pr-10"><Reveal text={c.title} className="display-lg" />{c.body && <p className="mt-6 max-w-sm text-lg leading-relaxed text-smoke"><T>{c.body}</T></p>}<Cta c={c} className="mt-8" /></div>
        {items.map((p, i) => (
          <Link key={p.id} href={`/product/${p.slug}`} className={cx("group block w-[70vw] shrink-0 snap-start sm:w-[20rem]", i % 3 === 0 ? "lg:w-[27rem]" : i % 3 === 1 ? "lg:w-[20rem] lg:self-end lg:pb-[9svh]" : "lg:w-[20rem] lg:self-start lg:pt-[13svh]")}>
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
  useScene(ref, (el) => {
    el.querySelectorAll<HTMLElement>("[data-px]").forEach((b) => {
      const img = b.querySelector("img"), s = Number(b.dataset.px);
      gsap.fromTo(b, { clipPath: "inset(18% 12% 18% 12% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: b, start: "top 95%", end: "top 35%", scrub: true } });
      if (img) gsap.fromTo(img, { yPercent: -s, scale: 1.22 }, { yPercent: s, scale: 1.22, ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.fromTo(el.querySelector("[data-big]"), { letterSpacing: "0.02em" }, { letterSpacing: "-0.05em", ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "top 0%", scrub: true } });
  });
  const pic = (src: string | null | undefined, cls: string, s: number, sizes: string) => src && <div data-px={s} className={cx("relative overflow-hidden rounded-[28px]", cls)}><Image src={src} alt="" fill sizes={sizes} className="object-cover" /></div>;
  return (
    <section ref={ref} className="shell py-14 md:py-24">
      <h2 data-big className="display-xl whitespace-pre-line"><T>{c.title}</T></h2>
      {pic(c.image, "mt-8 aspect-square sm:aspect-video md:mt-14", 7, "94vw")}
      <div className="mt-6 grid gap-6 md:mt-10 md:grid-cols-[0.8fr_1.2fr] md:gap-10">
        {pic(c.image2, "aspect-4/5", 8, "(min-width: 768px) 38vw, 94vw")}
        <div className="flex flex-col justify-between gap-10"><Reveal as="p" text={c.body ?? ""} className="display-md max-w-[18em]" />{pic(c.image3, "aspect-16/10", 6, "(min-width: 768px) 56vw, 94vw")}</div>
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
    <section ref={ref} className="shell py-14 md:py-24">
      <div className="mb-10 grid items-end gap-5 md:grid-cols-[1.6fr_1fr] md:gap-16"><Reveal text={c.title} className="display-lg" /><Fade className="text-lg leading-relaxed text-smoke"><T>{c.body ?? ""}</T></Fade></div>
      <Safe3D className="relative h-[58svh] min-h-[25rem] overflow-hidden rounded-[32px] bg-blush md:h-[78svh]" fallback={p.model.poster && !p.slug ? <Image src={p.model.poster} alt={p.name} fill sizes="94vw" className="object-contain" /> : p.images[0] ? <Image src={p.images[0].url} alt={p.name} fill sizes="94vw" className="object-cover" /> : null}>
        <Viewer3D model={p.model} spots={spotsFor(p)} scroll={scroll} className="size-full" />
      </Safe3D>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
        <div className="no-bar -mx-5 flex max-w-[100vw] gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label={t("Choose a product")}>{items.map((x, k) => <button key={x.id} aria-pressed={k === i} onClick={() => setI(k)} className={cx("min-h-11 shrink-0 rounded-full px-5 text-sm font-medium transition", k === i ? "bg-ink text-white" : "bg-ivory hover:bg-line")}>{x.name}</button>)}</div>
        {p.slug && <Link href={`/product/${p.slug}`} className="link font-semibold"><T v={{ price: taka(p.now) }}>{"{price}, view product"}</T></Link>}
      </div>
    </section>
  );
}

export function Collections({ c, items }: { c: Copy; items: { name: string; slug: string; description: string; image: string | null }[] }) {
  if (!items.length) return null;
  return (
    <section className="shell py-14 md:py-24">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6"><Reveal text={c.title} className="display-lg" /><Link href="/collections" className="link font-semibold"><T>All collections</T></Link></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-12 lg:gap-6">
        {items.map((x, i) => (
          <Link key={x.slug} href={`/category/${x.slug}`} className={cx("group relative aspect-4/5 overflow-hidden rounded-[24px] bg-ivory lg:aspect-auto lg:h-[27rem] lg:rounded-[28px]", items.length % 2 === 1 && i === items.length - 1 && "col-span-2 aspect-video", span(i, items.length))}>
            {x.image && <Image src={x.image} alt="" fill sizes="(min-width: 1024px) 55vw, 48vw" className="object-cover transition duration-[1400ms] ease-silk group-hover:scale-105" />}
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
    <section className="shell grid gap-5 py-12 md:py-20">
      {items.map((b) => (
        <Link key={b.id} href={b.href} className="keep group relative isolate flex min-h-[24rem] items-end overflow-hidden rounded-[32px] bg-blush p-7 md:min-h-[32rem] md:items-center md:p-16">
          {b.image && <Image src={b.image} alt="" fill sizes="94vw" className="-z-10 object-cover transition duration-[1600ms] ease-silk group-hover:scale-[1.04]" />}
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
      {c.image && <div className={cx("relative aspect-4/5 overflow-hidden rounded-[28px]", c.side === "right" && "md:order-2")}><Image src={c.image} alt="" fill sizes="(min-width: 768px) 46vw, 94vw" className="object-cover" /></div>}
      <div><Reveal text={c.title} className="display-md" />{c.body && <Fade className="mt-6 max-w-lg text-lg leading-relaxed text-smoke"><T>{c.body ?? ""}</T></Fade>}<Cta c={c} className="mt-9" /></div>
    </section>
  );
}
export function Arrows({ prev, next, className }: { prev: () => void; next: () => void; className?: string }) {
  const t = useT();
  const b = "grid size-12 place-items-center rounded-full bg-white/80 backdrop-blur transition hover:bg-ink hover:text-white";
  return <div className={cx("flex gap-2", className)}><button type="button" aria-label={t("Previous")} className={b} onClick={prev}><ArrowLeft size={18} /></button><button type="button" aria-label={t("Next")} className={b} onClick={next}><ArrowRight size={18} /></button></div>;
}
