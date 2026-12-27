"use client";
import { T, useT } from "@/components/I18n";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import type { ModelConfig } from "../three/ProductModel";
import { Safe3D } from "../three/Safe3D";
import { Magnetic } from "../ui";
import { ArrowUpRight } from "lucide-react";
import { cx, taka } from "@/lib/format";
import { useScene } from "./anim";

const HeroScene = dynamic(() => import("../three/HeroScene"), { ssr: false });
export type HeroContent = { title: string; body: string; ctaLabel?: string; ctaHref?: string | null; cta2Label?: string; cta2Href?: string | null; image?: string | null; video?: string | null; chapters: string[]; petals?: boolean; petalColor?: string | null };

export type HeroPick = { slug: string; name: string; brand: string; now: number; image: string | null };
export function Hero({ c, model, pick }: { c: HeroContent; model: ModelConfig; pick?: HeroPick | null }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null), progress = useRef(0), [ready, setReady] = useState(false), [late, setLate] = useState(false), [still] = useState(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const tr = useT(), lines = tr(c.title).split("\n").filter(Boolean), n = c.chapters.length;
  useScene(ref, (el) => {
    const q = gsap.utils.selector(el), foot = el.querySelector<HTMLElement>("[data-foot]"), wide = matchMedia("(min-width: 768px) and (orientation: landscape)").matches;
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "clamp(top top)" /* never above the page: measured during the opening zoom it would count as already scrolled */, end: "bottom bottom", scrub: matchMedia("(pointer: coarse)").matches ? true : 0.6, onUpdate: (s) => { progress.current = s.progress; if (foot) foot.style.pointerEvents = s.progress > 0.1 ? "none" : ""; } } });
    tl.to(q("[data-l]"), { xPercent: wide ? -42 : 0, yPercent: wide ? 0 : -60, opacity: 0, duration: 0.3 }, 0.02)
      .to(q("[data-r]"), { xPercent: wide ? 42 : 0, yPercent: wide ? 0 : -60, opacity: 0, duration: 0.3 }, 0.02)
      .to(q("[data-foot]"), { opacity: 0, y: -40, duration: 0.14 }, 0.02);
    // Without 3D the photograph itself leans and comes closer.
    if (document.documentElement.classList.contains("lite")) tl.to(q("[data-still]"), { rotate: -7, scale: 1.1, yPercent: -5, duration: 0.42 }, 0.02).to(q("[data-still]"), { rotate: 5, scale: 1.16, duration: 0.5 }, 0.46);
    const span = 0.62 / Math.max(1, n);
    q("[data-ch]").forEach((ch, i) => {
      const at = 0.34 + i * span;
      tl.fromTo(ch, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: span * 0.32 }, at);
      if (i < n - 1) tl.to(ch, { opacity: 0, y: -60, duration: span * 0.28 }, at + span * 0.74);
    });
    tl.set({}, {}, 1);
  }, [n]);
  const split = (l: string) => { const w = l.split(" "), k = Math.max(1, w.length - Math.floor(w.length / 2)); return [w.slice(0, k).join(" "), w.slice(k).join(" ")]; };
  return (
    <section ref={ref} aria-label={t("Introduction")} className={cx("relative", n > 0 && "motion-safe:h-[185svh] md:motion-safe:h-[230svh]")}>
      <div className="aurora sticky top-0 isolate h-svh min-h-[36rem] overflow-hidden">
        {c.video && <video src={c.video} muted autoPlay loop playsInline className="absolute inset-0 -z-10 size-full object-cover opacity-60" />}
        <span aria-hidden className="hero-ring pointer-events-none absolute left-1/2 top-[57%] -z-10 aspect-square w-[78vw] max-w-[60svh] -translate-x-1/2 -translate-y-1/2 rounded-full md:landscape:top-1/2 md:landscape:w-[72svh] md:landscape:max-w-none" />
        <h1 className="absolute inset-x-0 top-[max(7.5rem,14svh)] z-0 md:landscape:top-1/2 md:landscape:-translate-y-[56%]">
          <span className="sr-only">{lines.join(" ")}</span>
          <span aria-hidden className="shell block text-center font-serif text-[min(13.8vw,8.6svh)] font-light leading-[0.98] max-[389px]:text-[min(12.6vw,6.4svh)] max-[389px]:leading-[0.93] md:portrait:text-[10vw] tracking-[-0.05em] md:landscape:text-[min(calc((min(100vw,96rem)-2*clamp(1.15rem,4vw,4rem)-38svh)/9.4),19svh)] md:landscape:leading-[1.04]">
            {lines.map((l, i) => { const [a, b] = split(l); return (
              <span key={i} className="flex flex-wrap justify-center gap-x-[0.24em] md:landscape:grid md:landscape:grid-cols-[1fr_38svh_1fr] md:landscape:gap-0">
                <span data-l className="block md:landscape:text-right"><span className="rise block" style={{ animationDelay: `${0.1 + i * 0.14}s` }}>{a}</span></span>
                {b && <span data-r className="block md:landscape:col-start-3 md:landscape:text-left"><span className="rise block" style={{ animationDelay: `${0.2 + i * 0.14}s` }}>{b}</span></span>}
              </span>); })}
          </span>
        </h1>
        <Safe3D eager light className="pointer-events-none absolute inset-0 z-10" fallback={<div data-still className="absolute inset-0"><Poster src={c.image} own={model.poster} /></div>}>
          <div className={cx("absolute inset-0", !late && "transition-opacity delay-200 duration-300", ready && "opacity-0")}><Poster src={c.image} own={model.poster} /></div>
          <div className={cx("absolute inset-0 transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")}><HeroScene petals={c.petals !== false} petalColor={c.petalColor || undefined} model={model} progress={progress} still={still} onReady={() => { setLate(progress.current > 0.03); setReady(true); }} /></div>
        </Safe3D>
        {c.chapters.map((t, i) => <p key={t} data-ch aria-hidden={false} className={cx("pointer-events-none absolute inset-x-0 bottom-[9svh] z-20 opacity-0 motion-reduce:hidden md:bottom-auto md:top-1/2 md:-translate-y-1/2")} style={{ zIndex: 20 + i }}><span className="shell block text-center font-serif text-[clamp(2.2rem,5.2vw,5.4rem)] font-light leading-[1.02] tracking-[-0.04em] md:text-left"><span className="block md:max-w-[min(8.5em,calc(50vw-26svh))]"><T>{t}</T></span></span></p>)}
        <div data-foot className="shell absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-5 pb-8 text-center max-[389px]:gap-3.5 max-[389px]:pb-5 md:flex-row md:items-end md:justify-between md:pb-12 md:text-left">
          <div className="flex flex-col gap-5">
          <p className={cx("rise max-w-[21rem] text-[1.02rem] max-[389px]:text-[0.94rem] leading-relaxed")} style={{ animationDelay: "0.55s" }}><T>{c.body}</T></p>
            {pick && <Link data-card href={`/product/${pick.slug}`} className="rise group hidden items-center gap-4 rounded-[22px] bg-white/60 p-2.5 pr-5 text-left shadow-soft backdrop-blur-md transition-colors hover:bg-white md:landscape:flex" style={{ animationDelay: "0.6s" }}>{pick.image && <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-blush"><Image src={pick.image} alt={pick.name} fill sizes="64px" className="object-cover" /></span>}<span><span className="block text-xs text-smoke">{pick.brand}</span><span className="block font-serif text-lg leading-tight tracking-tight">{pick.name}</span><span className="text-sm font-semibold">{taka(pick.now)}</span></span><ArrowUpRight size={18} className="ml-3 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" /></Link>}
          </div>
          <div className="rise flex flex-wrap justify-center gap-3 max-[389px]:gap-2 max-[429px]:flex-nowrap max-[429px]:[&_.btn]:px-4 max-[429px]:[&_.btn]:text-[0.78rem] max-[429px]:[&_.btn]:whitespace-nowrap" style={{ animationDelay: "0.65s" }}>
            {c.ctaLabel && c.ctaHref && <Magnetic><Link href={c.ctaHref} className="btn btn-ink"><T>{c.ctaLabel}</T></Link></Magnetic>}
            {c.cta2Label && c.cta2Href && <Magnetic><Link href={c.cta2Href} className="btn btn-line"><T>{c.cta2Label}</T></Link></Magnetic>}
          </div>
        </div>
      </div>
    </section>
  );
}
/** Posters from the 3D Studio are framed exactly like the live scene, so the change from one to the other is invisible. */
const Poster = ({ src, own }: { src?: string | null; own?: string | null }) => (own ? <Image src={own} alt={"Korean skincare"} width={900} height={900} priority className="absolute left-1/2 top-0 h-full w-auto max-w-none -translate-x-1/2 translate-y-[7%] scale-[0.743] md:landscape:-translate-y-[0.5%] md:landscape:scale-[1.214]" /> : src ? <Image src={src} alt={"A bottle of Korean serum"} width={985} height={1000} priority sizes="100vh" className="absolute left-1/2 top-0 h-full w-auto max-w-none -translate-x-1/2 translate-y-[7.2%] scale-[0.767] md:landscape:translate-y-[1.6%] md:landscape:scale-[1.3]" /> : null);
