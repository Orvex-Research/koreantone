"use client";
import { useEffect, useRef, type ReactNode } from "react";
export const openDrawer = () => dispatchEvent(new Event("kt:drawer"));
/**
 * The menu on a phone. It is always there, painted and waiting beside the screen, so a press only slides it: the graphics chip does that alone.
 * Nothing else may happen while it moves. A real modal window would make the browser work through the whole page behind it at the very press,
 * and drawing this through React's state would draw all links again; both were felt as a small hitch.
 */
export function Drawer({ path, title, children }: { path: string; title: string; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null), shade = useRef<HTMLDivElement>(null), shut = useRef(() => {});
  useEffect(() => {
    const d = box.current!, s = shade.current!, wide = matchMedia("(min-width: 1024px)"); let from: HTMLElement | null = null, late = 0;
    const set = (on: boolean) => {
      if (on === d.hasAttribute("open")) return; clearTimeout(late); d.toggleAttribute("open", on); s.toggleAttribute("data-on", on);
      if (on) from = document.activeElement as HTMLElement | null;
      // What matters to keyboards and screen readers waits until it has come to rest.
      late = window.setTimeout(() => { if (on) return d.querySelector<HTMLElement>("[data-close]")?.focus({ preventScroll: true }); if (d.contains(document.activeElement)) from?.focus({ preventScroll: true }); d.inert = true; }, 420);
      if (on) d.inert = false; d.ariaHidden = on ? null : "true";
    };
    const open = () => set(true), close = (shut.current = () => set(false)), grew = () => { if (wide.matches) close(); };
    const key = (e: KeyboardEvent) => { if (!d.hasAttribute("open")) return; if (e.key === "Escape") return close(); if (e.key !== "Tab") return; const all = [...d.querySelectorAll<HTMLElement>("a[href], button")], at = all.indexOf(document.activeElement as HTMLElement), to = at < 0 ? 0 : e.shiftKey && at === 0 ? all.length - 1 : !e.shiftKey && at === all.length - 1 ? 0 : -1; if (to >= 0) { e.preventDefault(); all[to]!.focus(); } };
    const tap = (e: Event) => { if ((e.target as Element).closest("[data-close]")) close(); }, stay = (e: Event) => e.preventDefault();
    d.inert = true; d.ariaHidden = "true"; addEventListener("kt:drawer", open); addEventListener("kt:leave", close); addEventListener("keydown", key); wide.addEventListener("change", grew); d.addEventListener("click", tap); s.addEventListener("click", close); s.addEventListener("wheel", stay, { passive: false });
    return () => { clearTimeout(late); removeEventListener("kt:drawer", open); removeEventListener("kt:leave", close); removeEventListener("keydown", key); wide.removeEventListener("change", grew); d.removeEventListener("click", tap); s.removeEventListener("click", close); s.removeEventListener("wheel", stay); };
  }, []);
  useEffect(() => shut.current(), [path]);
  return <div className="no-print lg:hidden"><div ref={shade} aria-hidden className="drawer-shade" /><dialog ref={box} aria-modal="true" aria-label={title} className="drawer lacquer text-white">{children}</dialog></div>;
}
