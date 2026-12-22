"use client";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";

const known = new Map<boolean, boolean>();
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
    const save = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const info = strict ? gl?.getExtension("WEBGL_debug_renderer_info") : null;
    const software = !!info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)));
    cached = !!gl && !save && !software;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { cached = false; }
  // A "no" may only mean the graphics chip was busy, for instance right after a reload, so it is asked again.
  if (cached) known.set(asked, true);
  return cached;
}
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
/** Mounts 3D only near the viewport and only where it can run. Everyone else keeps the photograph. */
export function Safe3D({ fallback, children, className, eager, asked }: { fallback: ReactNode; children: ReactNode; className?: string; eager?: boolean; asked?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [go, setGo] = useState(false), again = useState(0);
  useEffect(() => {
    let k: ReturnType<typeof setTimeout> | undefined; const [tries, setTries] = again;
    if (!canRender3D(asked)) { if (tries < 3) k = setTimeout(() => setTries(tries + 1), 700 * (tries + 1)); return () => clearTimeout(k); }
    if (eager) {
      // Let the headline paint first; the 3D bundle starts once the main thread is free.
      const w = window as unknown as { requestIdleCallback?: (f: () => void, o: object) => number };
      const t = setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(() => setGo(true), { timeout: 600 }) : setGo(true)), 120);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { setGo(true); io.disconnect(); } }, { rootMargin: "500px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [eager, asked, again[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={className}>{go ? <Boundary fallback={fallback}>{children}</Boundary> : fallback}</div>;
}
