"use client";
import { useEffect, useRef } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";

/** Lenis drives the scroll and GSAP's clock drives Lenis, so pins and parallax never drift apart. */
export function SmoothScroll() {
  const path = usePathname(), ref = useRef<Lenis | null>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    // A finger scrolls the page itself, smoother than any script could.
    if (matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    const l = new Lenis({ lerp: 0.11, anchors: true }); (window as { __lenis?: unknown }).__lenis = l;
    ref.current = l;
    l.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l.raf(t * 1000), stop = () => l.stop(), start = () => l.start();
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    addEventListener("lenis:stop", stop); addEventListener("lenis:start", start);
    return () => { gsap.ticker.remove(tick); removeEventListener("lenis:stop", stop); removeEventListener("lenis:start", start); l.destroy(); ref.current = null; delete (window as { __lenis?: unknown }).__lenis; };
  }, []);
  useEffect(() => { ref.current?.resize(); }, [path]);
  return null;
}

/** A soft light that follows the pointer and opens over things you can press. Mouse only. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const el = ref.current!, x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" }), y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
    let was = false;
    const f = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY);
      const on = !!(e.target as Element).closest?.("a,button,label,[data-cursor]");
      if (on !== was) { was = on; gsap.to(el, { scale: on ? 2.1 : 1, opacity: on ? 0.55 : 0.32, duration: 0.5, ease: "power3" }); }
    };
    const out = () => gsap.to(el, { opacity: 0, duration: 0.3 });
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });
    addEventListener("pointermove", f, { passive: true }); document.documentElement.addEventListener("pointerleave", out);
    return () => { removeEventListener("pointermove", f); document.documentElement.removeEventListener("pointerleave", out); };
  }, []);
  return <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-50 size-9 rounded-full bg-clay opacity-0 will-change-transform" />;
}
