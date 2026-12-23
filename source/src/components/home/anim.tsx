"use client";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cx } from "@/lib/format";
import { useT } from "../I18n";

if (typeof window !== "undefined") window.addEventListener("kt:arrived", () => ScrollTrigger.refresh());
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
export const MOTION = "(prefers-reduced-motion: no-preference)";
/** Runs GSAP only for visitors who allow motion, scoped to one element and cleaned up with it. */
export function useScene(ref: RefObject<HTMLElement | null>, fn: (el: HTMLElement, wide: boolean) => void, deps: unknown[] = []) {
  useIso(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(ref.current!);
    mm.add({ motion: MOTION, wide: "(min-width: 1024px)" }, (c) => { if (c.conditions!.motion) fn(ref.current!, !!c.conditions!.wide); });
    return () => mm.revert();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
/** Headline whose words rise out of a mask, line by line. */
export function Reveal({ text: raw, as: Tag = "h2", className }: { text: string; as?: "h1" | "h2" | "p"; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null), text = useT()(raw);
  useScene(ref, (el) => {
    gsap.from(el.querySelectorAll("[data-w]"), { yPercent: 115, rotate: 5, duration: 0.95, stagger: 0.045, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 97%" } });
  }, [text]);
  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{text.replace(/\n/g, " ")}</span>
      <span aria-hidden>{text.split("\n").map((l, i) => <span key={i} className="block">{l.split(" ").map((w, j) => <span key={j} className="-my-[0.14em] inline-block overflow-clip py-[0.14em] align-bottom"><span data-w className="inline-block origin-bottom-left whitespace-pre">{w}{j < l.split(" ").length - 1 ? " " : ""}</span></span>)}</span>)}</span>
    </Tag>
  );
}
export function Fade({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, (el) => { gsap.from(el, { opacity: 0, y: 26, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 98%" } }); });
  return <div ref={ref} className={cx(className)}>{children}</div>;
}
