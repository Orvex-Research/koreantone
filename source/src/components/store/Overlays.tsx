"use client";
import { T, useT } from "@/components/I18n";
import { useLabels } from "../Brand";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, Search, Trash2 } from "lucide-react";
import type { ProductCard, ProductDetail } from "@/lib/catalog";
import type { Quote } from "@/lib/pricing";
import { api, refreshUser, track, useShop, useUi } from "@/lib/client";
import { cx, taka } from "@/lib/format";
import { CloseButton, Dialog, Empty, Qty, Spinner, Stars } from "../ui";
import { BuyBox } from "./BuyBox";

export type FullQuote = Quote & { methods: string[]; codLimit: number; codNote: string };
/** Prices the bag on the server. Old replies are dropped, so quick clicks can't show a stale total. */
export function useQuote(district?: string, enabled = true) {
  const lines = useShop((s) => s.lines), coupon = useShop((s) => s.coupon);
  const [q, setQ] = useState<FullQuote | null>(null), [error, setError] = useState(""), [loading, setLoading] = useState(true), n = useRef(0), [again, retry] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const id = ++n.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await api<FullQuote>("/api/cart/quote", "POST", { lines, coupon: coupon || undefined, district: district || undefined });
        if (id !== n.current) return;
        // Forget variants that were deleted from the shop.
        const gone = lines.filter((l) => !r.lines.some((x) => x.variantId === l.variantId));
        gone.forEach((l) => useShop.getState().remove(l.variantId));
        setQ(r); setError("");
      } catch (e) {
        if (id === n.current) setError((e as Error).message);
      }
      if (id === n.current) setLoading(false);
    }, 120);
    return () => clearTimeout(t);
  }, [lines, coupon, district, enabled, again]);
  return { quote: q, error, loading, retry: () => retry((x) => x + 1) };
}

export function BagLines({ quote }: { quote: Quote }) {
  const { setQty, remove } = useShop.getState();
  return (
    <ul className="divide-y divide-line">
      {quote.lines.map((l) => (
        <li key={l.variantId} className="flex gap-4 py-5">
          <Link href={`/product/${l.slug}`} tabIndex={-1} aria-hidden className="relative h-28 w-22 shrink-0 overflow-hidden rounded-2xl bg-ivory">{l.image && <Image src={l.image} alt="" fill sizes="96px" className="object-cover" />}</Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex justify-between gap-3">
              <div className="min-w-0"><p className="text-xs text-smoke">{l.brand}</p><Link href={`/product/${l.slug}`} className="font-serif leading-snug tracking-tight">{l.name}</Link><p className="mt-0.5 text-sm text-smoke">{l.variant}</p></div>
              <p className="text-sm font-semibold tabular-nums">{taka(l.lineTotal)}</p>
            </div>
            {l.problem && <p className="mt-1 flex items-center gap-1.5 text-sm text-bad"><CircleAlert size={14} /><T>{l.problem}</T>{l.available > 0 && <button type="button" className="link font-semibold" onClick={() => setQty(l.variantId, l.available)}><T v={{ n: l.available }}>{"Update to {n}"}</T></button>}</p>}
            <div className="mt-auto flex items-center justify-between pt-2">
              <Qty small value={l.quantity} max={Math.max(l.available, 1)} onChange={(n) => setQty(l.variantId, n)} label={`Quantity of ${l.name}`} />
              <button type="button" onClick={() => remove(l.variantId)} aria-label={`Remove ${l.name}`} className="grid size-10 place-items-center rounded-full text-smoke hover:bg-blush hover:text-bad"><Trash2 size={17} /></button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
function FreeShipping({ q }: { q: Quote }) {
  const over = q.zone?.freeOver;
  if (over == null || !q.lines.length) return null;
  const at = q.subtotal - q.discount, left = Math.max(0, over - at);
  return (
    <div className="rounded-2xl bg-blush px-4 py-3 text-sm">
      <p>{left ? <T v={{ amount: taka(left) }}>{"Add {amount} more for free delivery"}</T> : <T>{"Delivery is on us"}</T>}</p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white"><div className="h-full origin-left rounded-full bg-clay transition-transform duration-700 ease-silk" style={{ transform: `scaleX(${Math.min(1, at / over)})` }} /></div>
    </div>
  );
}

function Bag() {
  const labels = useLabels();
  const bag = useUi((s) => s.bag), set = useUi((s) => s.set), close = () => set({ bag: false }), router = useRouter();
  const n = useShop((s) => s.lines.length), { quote, error, loading, retry } = useQuote(undefined, bag);
  return (
    <Dialog open={bag} onClose={close} title="Shopping bag" side="right">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-6 pt-5"><h2 className="text-2xl tracking-tight">{labels.bagTitle}</h2><CloseButton onClick={close} /></div>
        {n === 0 ? <div className="p-6"><Empty title="Nothing here yet" body="Your next ritual is a few clicks away."><button className="btn btn-ink" onClick={() => { close(); router.push("/shop"); }}><T>Browse the shop</T></button></Empty></div>
          : error ? <div className="p-6"><Empty title="We couldn’t load your bag" body={error}><button className="btn btn-ink" onClick={retry}><T>Try again</T></button></Empty></div>
          : !quote ? <div className="space-y-4 p-6">{[1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div>
          : <>
            <div className="flex-1 overflow-y-auto px-6 pt-4" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}><FreeShipping q={quote} /><BagLines quote={quote} /></div>
            <div className="border-t border-line p-6">
              <p className="flex justify-between text-lg"><span><T>Subtotal</T></span><span className={cx("font-semibold tabular-nums", loading && "opacity-50")}>{taka(quote.subtotal)}</span></p>
              <p className="mt-1 text-sm text-smoke"><T>{"Delivery and codes are applied at the next step."}</T></p>
              <div className="mt-5 grid grid-cols-2 gap-3"><button className="btn btn-line" onClick={() => { close(); router.push("/cart"); }}><T>View bag</T></button><button className="btn btn-ink" disabled={!quote.ok} onClick={() => { close(); router.push("/checkout"); }}>{labels.checkout}</button></div>
            </div>
          </>}
      </div>
    </Dialog>
  );
}
function SearchPanel() {
  const t = useT();
  const search = useUi((s) => s.search), set = useUi((s) => s.set), router = useRouter(), close = () => set({ search: false });
  const [q, setQ] = useState(""), [res, setRes] = useState<{ total: number; items: ProductCard[] } | null>(null), [err, setErr] = useState("");
  useEffect(() => {
    if (!search) return;
    let on = true;
    const t = setTimeout(async () => {
      try { const r = await api(`/api/products?q=${encodeURIComponent(q)}`); if (on) { setRes(r); setErr(""); } } catch (e) { if (on) setErr((e as Error).message); }
    }, 180);
    return () => { on = false; clearTimeout(t); };
  }, [q, search]);
  const go = (url: string) => { close(); router.push(url); };
  return (
    <Dialog open={search} onClose={close} title="Search" side="top">
      <div className="shell py-6 md:py-10">
        <form role="search" className="flex items-center gap-3 border-b border-ink pb-3" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { track("Search", { search_string: q.trim() }); go(`/shop?q=${encodeURIComponent(q.trim())}`); } }}>
          <Search size={22} aria-hidden /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Serum, ginseng, sunscreen")} aria-label={t("Search products")} className="min-w-0 flex-1 bg-transparent font-serif text-2xl! tracking-tight outline-none placeholder:text-stone md:text-4xl!" /><CloseButton onClick={close} />
        </form>
        <p className="mb-4 mt-6 text-sm text-smoke" aria-live="polite"><T>{err || (!res ? "Searching" : q.trim() ? (res.total ? `${res.total} ${res.total === 1 ? "result" : "results"}` : `Nothing matches “${q}”. Try a category or an ingredient.`) : "Popular right now")}</T></p>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {res?.items.map((p) => <li key={p.id}><Link href={`/product/${p.slug}`} onClick={close} className="group block"><span className="relative block aspect-4/5 overflow-hidden rounded-2xl bg-ivory">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="200px" className="object-cover transition duration-700 group-hover:scale-105" />}</span><span className="mt-2 block font-serif text-sm leading-snug">{p.name}</span><span className="text-sm text-smoke">{taka(p.now)}</span></Link></li>)}
        </ul>
        {res && res.total > res.items.length && q.trim() && <button className="btn btn-line mt-8" onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)}><T>See all</T> {res.total}</button>}
      </div>
    </Dialog>
  );
}
function QuickView() {
  const quick = useUi((s) => s.quick), set = useUi((s) => s.set), close = () => set({ quick: null });
  const [p, setP] = useState<ProductDetail | null>(null), [err, setErr] = useState(""), [img, setImg] = useState(0);
  useEffect(() => {
    if (!quick) return;
    setP(null); setErr(""); setImg(0);
    api<ProductDetail>(`/api/products/${quick}`).then(setP).catch((e) => setErr(e.message));
  }, [quick]);
  return (
    <Dialog open={!!quick} onClose={close} title="Quick view">
      <CloseButton onClick={close} className="absolute right-3 top-3 z-10 bg-white/85" />
      {err ? <div className="p-10"><Empty title="We couldn’t load this product" body={err} /></div> : !p ? <div className="grid gap-6 p-6 md:grid-cols-2"><div className="skeleton aspect-4/5" /><div className="skeleton h-60" /></div> : (
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-square bg-ivory md:aspect-auto md:min-h-[36rem]">
            {p.images[img] && <Image src={p.images[img].url} alt={p.images[img].alt} fill sizes="(min-width: 768px) 32rem, 94vw" className="object-cover" />}
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1">{p.images.map((_, i) => <button key={i} aria-label={`Image ${i + 1}`} aria-current={i === img} onClick={() => setImg(i)} className="grid size-8 place-items-center"><span className={cx("size-2 rounded-full transition", i === img ? "scale-125 bg-ink" : "bg-ink/30")} /></button>)}</div>
          </div>
          <div className="p-6 md:p-10">
            <p className="text-sm text-smoke">{p.brand}</p><h2 className="mt-1 pr-8 text-3xl leading-tight tracking-tight">{p.name}</h2>
            {p.reviews > 0 && <p className="mt-2 flex items-center gap-2 text-sm text-smoke"><Stars value={p.rating} />{p.rating} ({p.reviews})</p>}
            <div className="mt-5"><BuyBox p={p} onDone={close} /></div>
            {p.tagline && <p className="mt-6 leading-relaxed text-smoke"><T>{p.tagline}</T></p>}
            <Link href={`/product/${p.slug}`} onClick={close} className="link mt-6 inline-block text-sm font-semibold"><T>Full details</T></Link>
          </div>
        </div>
      )}
    </Dialog>
  );
}
function CompareBar() {
  const c = useShop((s) => s.compare), path = usePathname();
  return (
    <AnimatePresence>
      {c.length > 0 && path !== "/compare" && !path.startsWith("/checkout") && (
        <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit items-center gap-2 rounded-full bg-ink py-2 pl-6 pr-2 text-sm text-white shadow-soft">
          <span><T v={{ n: c.length }}>{"{n} to compare"}</T></span><button className="min-h-10 px-3 text-white/70 hover:text-white" onClick={() => useShop.setState({ compare: [] })}><T>Clear</T></button><Link href="/compare" className="btn min-h-10 bg-white text-ink hover:bg-blush"><T>Compare</T></Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export function Toast() {
  const t = useUi((s) => s.toast);
  return (
    <div className="pointer-events-none fixed inset-x-4 top-20 z-[60] flex justify-center" role="status" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {t && <motion.p key={t.id} initial={{ opacity: 0, y: -14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -10 }} className={cx("flex items-center gap-2.5 rounded-full px-5 py-3 text-sm font-medium text-white shadow-soft", t.bad ? "bg-bad" : "bg-ink")}>{t.bad ? <CircleAlert size={16} /> : <Check size={16} />}<T>{t.text}</T></motion.p>}
      </AnimatePresence>
    </div>
  );
}
export function Overlays() {
  useEffect(() => { void useShop.persist.rehydrate(); void refreshUser(); }, []);
  return <><Bag /><SearchPanel /><QuickView /><CompareBar /><Toast /></>;
}
export { Spinner };
