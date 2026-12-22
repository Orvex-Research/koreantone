"use client";
import { T, useT } from "@/components/I18n";
import { useLabels } from "../Brand";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Tag, X } from "lucide-react";
import type { Quote } from "@/lib/pricing";
import { useShop } from "@/lib/client";
import { cx, taka } from "@/lib/format";
import { Empty } from "../ui";
import { BagLines, useQuote } from "./Overlays";

export function Coupon({ quote, loading }: { quote: Quote; loading: boolean }) {
  const t = useT();
  const { coupon, setCoupon } = useShop(), [v, setV] = useState(""), apply = () => setCoupon(v.trim().toUpperCase());
  if (quote.coupon) return <p className="flex items-center justify-between gap-3 rounded-2xl bg-blush py-1.5 pl-4 pr-1.5 text-sm"><span className="flex items-center gap-2"><Tag size={15} /><strong>{quote.coupon.code}</strong>{quote.coupon.description}</span><button type="button" aria-label={t("Remove code")} onClick={() => setCoupon("")} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-white"><X size={15} /></button></p>;
  return (
    <div>
      <div className="flex gap-2"><input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (v.trim()) apply(); } }} aria-label={t("Discount code")} aria-invalid={!!quote.couponError} placeholder={t("Discount code")} autoCapitalize="characters" className="field min-w-0 uppercase placeholder:normal-case" /><button type="button" onClick={apply} className="btn border border-line bg-white hover:bg-line" disabled={!v.trim() || loading}><T>Apply</T></button></div>
      {quote.couponError && coupon && <p role="alert" className="mt-2 text-sm text-bad"><T>{quote.couponError}</T></p>}
    </div>
  );
}
export function Totals({ q, loading }: { q: Quote; loading?: boolean }) {
  const row = (a: string, b: string, big?: boolean) => <div className={cx("flex justify-between", big && "border-t border-line pt-4 text-xl font-semibold")}><dt><T>{a}</T></dt><dd className="tabular-nums"><T>{b}</T></dd></div>;
  return <dl className={cx("space-y-3 transition-opacity", loading && "opacity-50")} aria-busy={loading}>{row("Subtotal", taka(q.subtotal))}{q.discount > 0 && row("Discount", `−${taka(q.discount)}`)}{row(q.shippingEstimated ? "Delivery (estimate)" : `Delivery${q.zone ? `, ${q.zone.name}` : ""}`, q.shipping ? taka(q.shipping) : "Free")}{row("Total", taka(q.total), true)}</dl>;
}
export function CartPage() {
  const labels = useLabels();
  const n = useShop((s) => s.lines.length), [ready, setReady] = useState(false), { quote, loading, error, retry } = useQuote(undefined, ready && n > 0);
  useEffect(() => { const u = useShop.persist.onFinishHydration(() => setReady(true)); if (useShop.persist.hasHydrated()) setReady(true); return u; }, []);
  return (
    <div className="shell pt-10">
      <h1 className="display-lg mb-10">{labels.bagTitle}</h1>
      {ready && !n ? <Empty title="Your bag is empty" body="Start with a serum, or see what others return to."><Link href="/shop" className="btn btn-ink"><T>Browse the shop</T></Link><Link href="/category/best-sellers" className="btn btn-line"><T>Best sellers</T></Link></Empty>
        : error ? <Empty title="We couldn’t load your bag" body={error}><button className="btn btn-ink" onClick={retry}><T>Try again</T></button></Empty>
        : !quote ? <div className="grid gap-10 lg:grid-cols-[1.7fr_1fr]"><div className="space-y-4">{[1, 2].map((i) => <div key={i} className="skeleton h-32" />)}</div><div className="skeleton h-72" /></div>
        : <div className="grid items-start gap-12 lg:grid-cols-[1.7fr_1fr] lg:gap-20"><BagLines quote={quote} /><aside className="space-y-6 rounded-[28px] bg-ivory p-7 lg:sticky lg:top-24"><Coupon quote={quote} loading={loading} /><Totals q={quote} loading={loading} />{quote.ok ? <Link href="/checkout" className="btn btn-ink w-full">{labels.checkout}</Link> : <p className="text-sm text-bad"><T>{"Update the marked items to continue."}</T></p>}</aside></div>}
    </div>
  );
}
