"use client";
import { SAMPLES } from "@/lib/photos";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Copy } from "lucide-react";
import { create } from "zustand";
import { useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import { canPush, enablePush, pushOn } from "@/lib/push-client";
import { T } from "../I18n";
import { CloseButton, Dialog, Spinner } from "../ui";

export type Popup = { image: string | null; design: boolean; title: string; text: string; code: string; button: string; href: string; where: "home" | "all"; often: "always" | "day" | "once"; delay: number; v: string };
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

/** The poster goes first. The small card about notifications waits until it is closed. */
const usePoster = create<{ due: boolean; open: boolean }>(() => ({ due: false, open: false }));
const PETALS = [[8, 0, 7, 15], [22, 2.6, 8.5, 11], [38, 5.1, 7.5, 9], [57, 1.4, 9, 13], [73, 3.8, 7, 10], [90, 0.8, 8, 14]] as const;
/** The built-in poster: the bottle floats in front of the discount, which is read from the title. */
function Scene({ title }: { title: string }) {
  const n = /\d+\s?%|[৳$]\s?\d[\d,]*|\d[\d,]*\s?৳/.exec(title)?.[0].replace(/\s/g, "");
  return <div aria-hidden className="offer-scene relative h-60 overflow-hidden sm:h-auto sm:min-h-[29rem]">
    <span className="offer-sun absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full sm:size-80" /><span className="offer-ring absolute left-1/2 top-1/2 size-52 rounded-full border border-dashed sm:size-72" />
    {n && <span className="offer-num absolute inset-x-0 top-1/2 text-center font-serif font-light leading-none tracking-[-0.05em]" style={{ fontSize: `clamp(5rem, ${n.length > 4 ? 22 : 34}vw, ${n.length > 4 ? 7 : 10.5}rem)` }}>{n}</span>}
    {SAMPLES && <span className="offer-bottle absolute left-1/2 top-1/2 block aspect-[985/1000] h-[152%] sm:h-[118%]"><span className="offer-float absolute inset-0 block"><Image src="/scenes/hero-bottle.webp" alt="" fill sizes="34rem" className="object-contain" /></span></span>}
    {PETALS.map(([x, d, t, w]) => <i key={x} className="offer-petal absolute -top-5" style={{ left: `${x}%`, width: w, height: w * 1.35, animationDelay: `${d - 4}s`, animationDuration: `${t}s` }} />)}
  </div>;
}
export function OfferPoster({ p }: { p: Popup }) {
  const [open, setOpen] = useState(false), path = usePathname(), say = useUi((s) => s.say), key = `kt-offer-${p.v}`;
  const here = p.where === "home" ? path === "/" : !/^\/(checkout|cart|order|login|register|forgot|reset)/.test(path);
  useEffect(() => {
    usePoster.setState({ due: false }); if (!here) return setOpen(false);
    const last = Number(read(key) ?? 0);
    // "Always" still means once per visit, not once per page.
    const seen = p.often === "always" ? sessionStorage.getItem(key) : p.often === "once" ? last : last > Date.now() - 86_400_000;
    if (seen) return; usePoster.setState({ due: p.delay <= 8 });
    const t = setTimeout(() => { const ui = useUi.getState(); if (ui.bag || ui.menu || ui.search || ui.quick || document.querySelector("dialog[open]")) return usePoster.setState({ due: false }); setOpen(true); write(key, String(Date.now())); sessionStorage.setItem(key, "1"); }, p.delay * 1000);
    return () => clearTimeout(t);
  }, [here]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { usePoster.setState({ open }); return () => usePoster.setState({ open: false }); }, [open]);
  const close = () => { setOpen(false); usePoster.setState({ due: false }); }, two = p.design || !!p.image;
  return (
    <Dialog open={open} onClose={close} title="Special offer" className={cx("offer", two ? "max-w-3xl!" : "max-w-lg!")}>
      <div className={two ? "grid sm:grid-cols-2" : ""}>
        {p.design ? <Scene title={p.title} /> : p.image && <div className="grid place-items-center bg-blush"><Image src={p.image} alt={p.title} width={900} height={900} sizes="(min-width: 640px) 24rem, 94vw" className="block h-auto max-h-[52dvh] w-full object-contain sm:max-h-[84dvh]" /></div>}
        <div className="offer-words flex flex-col items-center justify-center gap-3.5 px-6 pb-8 pt-6 text-center sm:gap-5 sm:p-10">
          {p.title && <h2 className="text-balance text-[clamp(1.9rem,4vw,2.7rem)] font-light leading-[1.06] tracking-[-0.03em]"><T>{p.title}</T></h2>}
          {p.text && <p className="whitespace-pre-line leading-relaxed text-smoke"><T>{p.text}</T></p>}
          {p.code && <button type="button" className="offer-ticket group flex min-h-14 w-full max-w-72 items-center justify-between gap-3 px-7 font-semibold tracking-[0.12em]" onClick={async () => { try { await navigator.clipboard.writeText(p.code); say("Code copied"); } catch { say(p.code); } }}><span>{p.code}</span><Copy size={17} aria-hidden className="transition-transform duration-300 group-hover:scale-115" /><span className="sr-only"><T>Copy code</T></span></button>}
          {p.button && <Link href={p.href} onClick={close} className="btn btn-ink offer-go relative w-full max-w-72 overflow-hidden"><T>{p.button}</T></Link>}
        </div>
      </div>
      <CloseButton onClick={close} className="absolute right-3 top-3 z-10 bg-white/85 shadow-soft" />
    </Dialog>
  );
}

/** Asks in the page first. The browser's own box only opens after a yes, so a "not now" never blocks the site for good. */
export function PushAsk({ text, delay }: { text: string; delay: number }) {
  const covered = usePoster((s) => s.open);
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), path = usePathname(), say = useUi((s) => s.say);
  useEffect(() => {
    if (Number(read("kt-push") ?? 0) > Date.now() - 7 * 86_400_000 || (canPush() && Notification.permission === "granted")) return;
    // Never on top of the offer poster or an open window: it waits until that is closed.
    let t: ReturnType<typeof setTimeout>; const look = () => { if (usePoster.getState().due || document.querySelector("dialog[open]")) t = setTimeout(look, 700); else setShow(true); };
    t = setTimeout(look, delay * 1000);
    return () => clearTimeout(t);
  }, []);
  const done = () => { write("kt-push", String(Date.now())); setShow(false); };
  return (
    <AnimatePresence>{show && !covered && !/^\/(checkout|cart|order)/.test(path) && (
      <motion.div role="region" aria-label="Notifications" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.6 }} className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-[24px] border border-line bg-white p-5 shadow-soft sm:left-6 sm:right-auto sm:mx-0">
        <p className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-blush"><Bell size={18} /></span><span className="pt-2 leading-snug"><T>{text}</T></span></p>
        <div className="mt-4 flex gap-2"><button type="button" className="btn btn-ink min-h-11 flex-1 px-4" disabled={busy} onClick={async () => { setBusy(true); try { if (canPush() && Notification.permission !== "denied") { await enablePush(); say("Notifications are on"); } else say("Done. News appears under the bell at the top."); } catch (e) { say((e as Error).message, true); } setBusy(false); done(); }}>{busy && <Spinner />}<T>Yes, notify me</T></button><button type="button" className="btn btn-soft min-h-11 px-4" onClick={done}><T>Not now</T></button></div>
      </motion.div>)}
    </AnimatePresence>
  );
}
export function PushOrder({ order }: { order: { number: string; key: string } }) {
  const [state, set] = useState<"off" | "on" | "no">("no"), [busy, setBusy] = useState(false), say = useUi((s) => s.say);
  useEffect(() => {
    if (!canPush() || Notification.permission === "denied") return;
    // Already subscribed on this device: quietly tie it to this order's phone number as well.
    void pushOn().then((on) => { set(on ? "on" : "off"); if (on) void enablePush({ order }).catch(() => {}); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (state !== "off") return null;
  return <button type="button" className="btn btn-soft bg-white! w-full" disabled={busy} onClick={async () => { setBusy(true); try { await enablePush({ order }); set("on"); say("Notifications are on"); } catch (e) { say((e as Error).message, true); } setBusy(false); }}>{busy ? <Spinner /> : <Bell size={16} />}<T>Get delivery updates on this device</T></button>;
}
/** Marks the opening cover as seen for this visit. */
export function CoverSeen() { useEffect(() => { sessionStorage.setItem("kt_seen", "1"); }, []); return null; }
