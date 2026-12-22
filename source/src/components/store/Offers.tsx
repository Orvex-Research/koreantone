"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Copy } from "lucide-react";
import { useUi } from "@/lib/client";
import { canPush, enablePush, pushOn } from "@/lib/push-client";
import { T } from "../I18n";
import { CloseButton, Dialog, Spinner } from "../ui";

export type Popup = { image: string | null; title: string; text: string; code: string; button: string; href: string; where: "home" | "all"; often: "always" | "day" | "once"; delay: number; v: string };
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

export function OfferPoster({ p }: { p: Popup }) {
  const [open, setOpen] = useState(false), path = usePathname(), say = useUi((s) => s.say), key = `kt-offer-${p.v}`;
  const here = p.where === "home" ? path === "/" : !/^\/(checkout|cart|order|login|register|forgot|reset)/.test(path);
  useEffect(() => {
    if (!here) return setOpen(false);
    const last = Number(read(key) ?? 0);
    // "Always" still means once per visit, not once per page.
    const seen = p.often === "always" ? sessionStorage.getItem(key) : p.often === "once" ? last : last > Date.now() - 86_400_000;
    if (seen) return;
    const t = setTimeout(() => { const ui = useUi.getState(); if (ui.bag || ui.menu || ui.search || ui.quick || document.querySelector("dialog[open]")) return; setOpen(true); write(key, String(Date.now())); sessionStorage.setItem(key, "1"); }, p.delay * 1000);
    return () => clearTimeout(t);
  }, [here]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => setOpen(false);
  return (
    <Dialog open={open} onClose={close} title="Special offer" className={p.image ? "max-w-3xl!" : "max-w-lg!"}>
      <div className={p.image ? "grid sm:grid-cols-2" : ""}>
        {p.image && <div className="relative aspect-4/3 overflow-hidden bg-blush sm:aspect-auto sm:min-h-[27rem]"><Image src={p.image} alt="" fill sizes="(min-width: 640px) 24rem, 94vw" className="page-in object-cover" /></div>}
        <div className="flex flex-col justify-center gap-4 p-7 text-center sm:p-10">
          {p.title && <h2 className="rise text-[clamp(1.8rem,4vw,2.6rem)] font-light leading-[1.08] tracking-[-0.03em]"><T>{p.title}</T></h2>}
          {p.text && <p className="whitespace-pre-line leading-relaxed text-smoke"><T>{p.text}</T></p>}
          {p.code && <button type="button" className="mx-auto flex min-h-12 items-center gap-3 rounded-2xl border border-dashed border-clay bg-ivory px-6 font-semibold tracking-wide" onClick={async () => { try { await navigator.clipboard.writeText(p.code); say("Code copied"); } catch { say(p.code); } }}>{p.code}<Copy size={16} aria-hidden /><span className="sr-only"><T>Copy code</T></span></button>}
          {p.button && <Link href={p.href} onClick={close} className="btn btn-ink mx-auto mt-1"><T>{p.button}</T></Link>}
        </div>
      </div>
      <CloseButton onClick={close} className="absolute right-3 top-3 z-10 bg-white/85" />
    </Dialog>
  );
}

/** Asks in the page first. The browser's own box only opens after a yes, so a "not now" never blocks the site for good. */
export function PushAsk({ text, delay }: { text: string; delay: number }) {
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), path = usePathname(), say = useUi((s) => s.say);
  useEffect(() => {
    if (Number(read("kt-push") ?? 0) > Date.now() - 7 * 86_400_000 || (canPush() && Notification.permission === "granted")) return;
    // Never on top of the offer poster or an open window: it waits until that is closed.
    let t: ReturnType<typeof setTimeout>; const look = () => { if (document.querySelector("dialog[open]")) t = setTimeout(look, 400); else setShow(true); };
    t = setTimeout(look, delay * 1000);
    return () => clearTimeout(t);
  }, []);
  const done = () => { write("kt-push", String(Date.now())); setShow(false); };
  return (
    <AnimatePresence>{show && !/^\/(checkout|cart|order)/.test(path) && (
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
