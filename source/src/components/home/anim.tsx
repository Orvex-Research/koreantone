"use client";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cx } from "@/lib/format";
import { useT } from "../I18n";

if (typeof window !== "undefined") window.addEventListener("kt:arrived", () => ScrollTrigger.refresh());
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** Pictures that drift against the scroll look good with a mouse. On phones they cost frames, so there they stand still. */
export const drifts = () => !matchMedia("(pointer: coarse)").matches;
export const MOTION = "(prefers-reduced-motion: no-preference)";
/** Runs GSAP only for visitors who allow motion, scoped to one element and cleaned up with it. */
export function useScene(ref: RefObject<HTMLElement | null>, fn: (el: HTMLElement, wide: boolean) => void, deps: unknown[] = []) {
  useIso(() => {
    // A section without anything to show draws nothing, so there is nothing to move either.
    if (!ref.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(ref.current);
    mm.add({ motion: MOTION, wide: "(min-width: 1024px)" }, (c) => { if (c.conditions!.motion) fn(ref.current!, !!c.conditions!.wide); });
    return () => mm.revert();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
const touch = () => typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches;
/** Phones: headings and texts fade in once, watched by the browser itself instead of a script on every scroll. */
function useShow(ref: RefObject<HTMLElement | null>) {
  const [on] = useState(touch);
  useIso(() => { if (!on) return; const e = ref.current!, io = new IntersectionObserver(([x]) => { if (x!.isIntersecting) { e.classList.add("in"); io.disconnect(); } }, { rootMargin: "0px 0px -2% 0px" }); io.observe(e); return () => io.disconnect(); }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return on;
}
/** Headline whose words rise out of a mask, line by line. */
export function Reveal({ text: raw, as: Tag = "h2", className }: { text: string; as?: "h1" | "h2" | "p"; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null), text = useT()(raw), phone = useShow(ref);
  useScene(ref, (el) => {
    if (phone) return;
    gsap.from(el.querySelectorAll("[data-w]"), { yPercent: 115, rotate: 5, duration: 0.95, stagger: 0.045, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 97%" } });
  }, [text]);
  return (
    phone ? <Tag ref={ref} className={cx("show whitespace-pre-line", className)}>{text}</Tag> : <Tag ref={ref} className={className}>
      <span className="sr-only">{text.replace(/\n/g, " ")}</span>
      <span aria-hidden>{text.split("\n").map((l, i) => <span key={i} className="block">{l.split(" ").map((w, j) => <span key={j} className="-my-[0.14em] inline-block overflow-clip py-[0.14em] align-bottom"><span data-w className="inline-block origin-bottom-left whitespace-pre">{w}{j < l.split(" ").length - 1 ? " " : ""}</span></span>)}</span>)}</span>
    </Tag>
  );
}
export function Fade({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), phone = useShow(ref);
  useScene(ref, (el) => { if (phone) return; gsap.from(el, { opacity: 0, y: 26, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 98%" } }); });
  return <div ref={ref} className={cx(phone && "show", className)}>{children}</div>;
}
