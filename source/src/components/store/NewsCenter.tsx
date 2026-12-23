"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, PackageCheck, Tag, X } from "lucide-react";
import { noteIcon } from "@/lib/push-client";
import { rpc } from "@/lib/sb";
import { cx, dateTime } from "@/lib/format";
import { CloseButton, Dialog } from "../ui";
import { T, useT } from "../I18n";
type Kept = { number: string; key: string; status: string; note: string | null };
type Item = { id: string; kind: "order" | "offer"; title: string; text: string; href: string; image?: string | null; at: string };
const DONE = ["DELIVERED", "CANCELLED", "REFUNDED"];
const get = <V,>(k: string, d: V): V => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? d; } catch { return d; } }, put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const mine = () => get<Kept[]>("kt-orders", []);
const useNews = create<{ items: Item[]; seen: string; open: boolean; card: Item | null; set(p: object): void }>((set) => ({ items: [], seen: "", open: false, card: null, set }));
/** Remembers an order in the browser that opened it, so the shop can say when something changes. */
export function FollowOrder({ number, orderKey, status, note }: { number: string; orderKey: string; status: string; note: string | null }) { useEffect(() => put("kt-orders", [{ number, key: orderKey, status, note }, ...mine().filter((o) => o.number !== number)].slice(0, 12)), [number, orderKey, status, note]); return null; }
export function NewsBell({ className }: { className?: string }) {
  const { items, seen, set } = useNews(), t = useT(), n = items.filter((i) => i.at > seen).length;
  return <button type="button" className={cx("relative", className)} aria-label={`${t("Notifications")}, ${n}`} onClick={() => set({ open: true })}><Bell size={20} />{n > 0 && <span key={n} className="pop absolute right-0.5 top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-clay-deep px-1 text-[0.65rem] font-bold text-[#fff]">{n}</span>}</button>;
}
const Icon = ({ i }: { i: Item }) => i.image ? <span className="relative size-12 shrink-0 overflow-hidden rounded-2xl bg-ivory"><Image src={i.image} alt="" fill sizes="48px" className="object-cover" /></span> : <span className="gilt grid size-12 shrink-0 place-items-center rounded-2xl text-[#211517]">{i.kind === "order" ? <PackageCheck size={20} /> : <Tag size={19} />}</span>;
type Pulse = { orders: { number: string; status: string; courier: string | null; tracking: string | null; note: { id: string; text: string } | null }[]; offers: { id: string; title: string; body: string; href: string; image: string | null; createdAt: string }[] };
/**
 * The shop's own notifications: offers for everyone, and every step of the visitor's own orders. They need no permission and no
 * extra set-up. Phone notifications while the site is closed are a separate thing and arrive through the service worker.
 */
export function NewsCenter({ steps }: { steps: Record<string, string | null> }) {
  const s = useNews(), t = useT(), path = usePathname(), r = useRouter(), onOrder = /^\/(order|account)/.test(path), [first] = useState(() => new Date(Date.now() - 86_400_000 * 7).toISOString());
  useEffect(() => {
    let stop = false; s.set({ items: get<Item[]>("kt-news", []), seen: get("kt-news-seen", "") });
    const look = async () => {
      if (document.hidden) return; const orders = mine(), open = orders.filter((o) => !DONE.includes(o.status));
      const now = await rpc<Pulse>("kt_pulse", { l: open.map(({ number, key }) => ({ number, key })) }).catch(() => null); if (stop || !now) return;
      const had = get<Item[]>("kt-news", []), fresh: Item[] = [], stamp = new Date().toISOString(); let moved = false;
      for (const n of now.orders) {
        const o = open.find((x) => x.number === n.number)!, href = `/order/${o.number}?key=${o.key}`, words = steps[n.status];
        if (n.status !== o.status && words) fresh.push({ id: `${o.number}-${n.status}`, kind: "order", title: t(words), text: n.status === "SHIPPED" && n.tracking ? `${o.number}. ${n.courier}: ${n.tracking}` : o.number, href, at: stamp });
        if (n.note && n.note.id !== o.note) fresh.push({ id: n.note.id, kind: "order", title: t("Message from the store"), text: n.note.text, href, at: stamp });
        if (n.status !== o.status || (n.note?.id ?? null) !== o.note) moved = true, put("kt-orders", mine().map((x) => (x.number === n.number ? { ...x, status: n.status, note: n.note?.id ?? null } : x)));
      }
      for (const c of now.offers) if (c.createdAt > first && !had.some((x) => x.id === c.id)) fresh.push({ id: c.id, kind: "offer", title: c.title, text: c.body, href: c.href, image: c.image, at: c.createdAt });
      // An offer the owner deleted disappears here as well.
      const live = new Set(now.offers.map((c) => c.id)), items = [...fresh, ...had.filter((x) => x.kind === "order" || live.has(x.id))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
      put("kt-news", items); s.set({ items, ...(fresh.length && { card: fresh[0] }) });
      if (moved && onOrder) r.refresh();
      if (fresh.length && location.protocol !== "file:" && "Notification" in window && Notification.permission === "granted") void navigator.serviceWorker?.getRegistration().then((g) => g?.showNotification(fresh[0]!.title, { body: fresh[0]!.text, icon: noteIcon(), tag: fresh[0]!.id, data: { href: fresh[0]!.href } })).catch(() => {});
    };
    const a = setTimeout(look, 1200), b = setInterval(look, onOrder ? 10_000 : 25_000), v = () => { if (!document.hidden) void look(); }; document.addEventListener("visibilitychange", v);
    return () => { stop = true; clearTimeout(a); clearInterval(b); document.removeEventListener("visibilitychange", v); };
  }, [t, onOrder]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!s.card) return; const k = setTimeout(() => s.set({ card: null }), 12_000); return () => clearTimeout(k); }, [s.card]); // eslint-disable-line react-hooks/exhaustive-deps
  const shut = () => { const at = s.items[0]?.at ?? ""; put("kt-news-seen", at); s.set({ open: false, seen: at }); };
  return <>
    <AnimatePresence>{s.card && !s.open && <motion.div key={s.card.id} role="status" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.55 }} className="fixed inset-x-4 top-4 z-[70] mx-auto flex max-w-md items-start gap-3 rounded-[24px] border border-gold bg-white p-4 shadow-soft"><Icon i={s.card} /><span className="min-w-0 flex-1"><strong className="block font-semibold">{s.card.title}</strong><span className="block whitespace-pre-line break-words text-sm text-smoke">{s.card.text}</span><Link href={s.card.href} onClick={() => s.set({ card: null })} className="link mt-2 inline-block py-1 text-sm font-semibold"><T>{s.card.kind === "order" ? "See order" : "See offer"}</T></Link></span><button type="button" aria-label={t("Close")} className="-m-1 grid size-11 shrink-0 place-items-center" onClick={() => s.set({ card: null })}><X size={17} /></button></motion.div>}</AnimatePresence>
    <Dialog open={s.open} onClose={shut} title="Notifications" side="right"><div className="p-5 sm:p-7"><div className="mb-5 flex items-center justify-between"><h2 className="text-2xl tracking-tight"><T>Notifications</T></h2><CloseButton onClick={shut} label={t("Close")} /></div>
      {s.items.length ? <ul className="space-y-2.5">{s.items.map((i) => <li key={i.id}><Link href={i.href} onClick={shut} className={cx("flex items-start gap-3 rounded-2xl p-3.5 transition-colors hover:bg-blush", i.at > s.seen ? "bg-blush" : "bg-ivory")}><Icon i={i} /><span className="min-w-0"><strong className="block font-semibold leading-snug">{i.title}</strong><span className="mt-0.5 block whitespace-pre-line break-words text-sm text-smoke">{i.text}</span><span className="mt-1 block text-xs text-smoke">{dateTime(i.at)}</span></span></Link></li>)}</ul> : <p className="py-12 text-center text-smoke"><T>Nothing yet. Order updates and offers will appear here.</T></p>}</div></Dialog>
  </>;
}
