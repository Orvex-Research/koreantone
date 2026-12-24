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
/** How tall each part really was, so a part that still sleeps takes up the right room and going back lands where it should. */
const tall = new Map<string, number>();
/** Sections below the screen are built one after the other in quiet moments. All at once they would freeze a phone for half a second. */
export function Later({ id, awake, children }: { id: string; /** For the opening scene, wherever the owner puts it: its 3D and its sticky stage need a page that is always laid out. */ awake?: boolean; children: ReactNode }) {
  const [on, set] = useState(() => !lazy), [rest, setRest] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (on) return; const f = () => startTransition(() => set(true)); line.push(f); start();
    return () => { const i = line.indexOf(f); if (i >= 0) line.splice(i, 1); };
  }, [on]);
  // A picture inside a sleeping part cannot take part in the change of pages. So parts fall asleep only when it is over.
  useEffect(() => { let here = true; const sleep = () => void settled().then(() => { if (here) setRest(true); }); if (opening()) addEventListener("kt:arrived", sleep, { once: true }); else sleep(); return () => { here = false; removeEventListener("kt:arrived", sleep); }; }, []);
  useEffect(() => { if (!on) return; const w = new ResizeObserver(([e]) => { const h = e!.contentRect.height; if (h > 40) tall.set(id, h); }); w.observe(box.current!); return () => w.disconnect(); }, [on, id]);
  return on ? <div ref={box} className={awake || !rest ? undefined : "part"} style={awake || !rest ? undefined : { containIntrinsicSize: `auto ${Math.round(tall.get(id) ?? 700)}px` }}>{children}</div> : <div data-later className="min-h-[70svh]" />;
}
