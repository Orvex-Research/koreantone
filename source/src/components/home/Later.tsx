"use client";
import { startTransition, useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lazy, settled } from "@/web/router";

const line: (() => void)[] = []; let busy = false;
const idle = (f: () => void) => { const w = window as unknown as { requestIdleCallback?: (f: () => void, o: object) => void }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 250 }); else setTimeout(f, 30); };
const opening = () => !!document.getElementById("wait") || !!document.getElementById("drop");
function next() { const f = line.shift(); if (!f) { busy = false; ScrollTrigger.refresh(); return; } f(); void settled().then(() => idle(next)); }
function start() {
  if (busy || !line.length) return; busy = true;
  if (!opening()) return void settled().then(() => idle(next));
  const on = ["kt:arrived", "wheel", "touchmove", "keydown", "scroll"], go = () => { on.forEach((e) => removeEventListener(e, go)); idle(next); };
  on.forEach((e) => addEventListener(e, go, { passive: true }));
}
/** Sections below the screen are built one after the other in quiet moments. All at once they would freeze a phone for half a second. */
export function Later({ children }: { children: ReactNode }) {
  const [on, set] = useState(() => !lazy), mine = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (on) return; const f = (mine.current = () => startTransition(() => set(true))); line.push(f); start();
    return () => { const i = line.indexOf(f); if (i >= 0) line.splice(i, 1); };
  }, [on]);
  return on ? <>{children}</> : <div data-later className="min-h-[70svh]" />;
}
