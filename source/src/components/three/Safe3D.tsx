"use client";
import { settled } from "@/web/router";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";

const known = new Map<boolean, boolean>();
/** Phones: building a scene holds everything up for a moment. That must never fall into a movement of the finger, so it waits until the page has been still for a while and the scene is on the screen. */
function whenStill(box: () => Element | null, go: () => void) {
  if (!matchMedia("(pointer: coarse)").matches) { go(); return () => {}; }
  let last = performance.now(); const on = ["scroll", "touchstart", "touchmove"], hit = () => { last = performance.now(); }, stop = () => { clearInterval(t); on.forEach((e) => removeEventListener(e, hit)); };
  const t = setInterval(() => { const r = box()?.getBoundingClientRect(); if (performance.now() - last < 700 || !r || r.bottom < 80 || r.top > innerHeight - 80 || document.querySelector("dialog[open]")) return; stop(); go(); }, 200);
  on.forEach((e) => addEventListener(e, hit, { passive: true })); return stop;
}
/**
 * False when WebGL is missing or the visitor saves data. Unless they asked for 3D, it is also false where the
 * browser would draw it without a graphics chip, which freezes the page. localStorage "kt-3d" = "on" skips that check in tests.
 */
export function canRender3D(asked = false) {
  const hit = known.get(asked);
  if (hit !== undefined) return hit;
  let cached = false;
  try {
    const strict = !asked && localStorage.getItem("kt-3d") !== "on";
    const c = document.createElement("canvas"), gl = c.getContext("webgl2");
    // Phones with very little memory keep the photograph: a 3D scene can make them close the page.
    const small = strict && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 3;
    const save = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const info = strict ? gl?.getExtension("WEBGL_debug_renderer_info") : null;
    const software = !!info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)));
    cached = !!gl && !save && !software && !small;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { cached = false; }
  // A "no" may only mean the graphics chip was busy, for instance right after a reload, so it is asked again.
  if (cached) known.set(asked, true);
  return cached;
}
/** What breaks inside disappears alone, the rest of the page stays. */
export class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
/** Mounts 3D only near the viewport and only where it can run. Everyone else keeps the photograph. */
export function Safe3D({ fallback, pending, children, className, eager, asked, light }: { /** On phones with little power the photograph stays. */ light?: boolean; fallback: ReactNode; /** Shown while the scene is on its way, instead of the fallback. */ pending?: ReactNode; children: ReactNode; className?: string; eager?: boolean; asked?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [go, setGo] = useState(false), again = useState(0), [no, setNo] = useState(false);
  useEffect(() => {
    let k: ReturnType<typeof setTimeout> | undefined; const [tries, setTries] = again;
    if (light && document.documentElement.classList.contains("lite") && localStorage.getItem("kt-3d") !== "on") return setNo(true);
    if (!canRender3D(asked)) { setNo(true); if (tries < 3) k = setTimeout(() => setTries(tries + 1), 700 * (tries + 1)); return () => clearTimeout(k); }
    if (eager) {
      // The opening effect comes first. Starting underneath it would make both stutter, and the scene would measure a page that is still zooming.
      const w = window as unknown as { requestIdleCallback?: (f: () => void, o: object) => number }; let t: ReturnType<typeof setTimeout> | undefined, off = false, still = () => {};
      const start = () => { clearTimeout(t); t = setTimeout(() => void settled().then(() => { if (off) return; still = whenStill(() => ref.current, () => (w.requestIdleCallback ? w.requestIdleCallback(() => setGo(true), { timeout: 600 }) : setGo(true))); }), 120); };
      if (document.getElementById("wait") || document.getElementById("drop")) { window.addEventListener("kt:arrived", start, { once: true }); t = setTimeout(start, 9000); } else start();
      return () => { off = true; still(); clearTimeout(t); window.removeEventListener("kt:arrived", start); };
    }
    let off = false, still = () => {};
    const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { io.disconnect(); void settled().then(() => { if (!off) still = whenStill(() => ref.current, () => setGo(true)); }); } }, { rootMargin: "500px" });
    io.observe(ref.current!);
    return () => { off = true; still(); io.disconnect(); };
  }, [eager, asked, again[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={className}>{go ? <Boundary fallback={fallback}>{children}</Boundary> : pending && !no ? pending : fallback}</div>;
}
