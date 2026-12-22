"use client";
import { T, useT } from "@/components/I18n";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductCard as P, ProductDetail } from "@/lib/catalog";
import { api, useShop, useUi } from "@/lib/client";
import { Empty, Stars } from "../ui";
import { Price, ProductCard, stockLabel } from "./ProductCard";

function useHydrated() { const [r, set] = useState(false); useEffect(() => { const u = useShop.persist.onFinishHydration(() => set(true)); if (useShop.persist.hasHydrated()) set(true); return u; }, []); return r; }
const Loading = () => <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton aspect-3/4" />)}</div>;
export function SavedList() {
  const ids = useShop((s) => s.wish), ready = useHydrated(), [items, setItems] = useState<P[] | null>(null), [err, setErr] = useState("");
  useEffect(() => { if (ready) api(`/api/products?ids=${ids.join(",")}`).then((r) => { setItems(r.items); setErr(""); }).catch((e) => setErr(e.message)); }, [ids, ready]);
  if (err) return <Empty title="We couldn’t load your wishlist" body={err}><button className="btn btn-ink" onClick={() => location.reload()}><T>Try again</T></button></Empty>;
  if (!items) return <Loading />;
  const list = items.filter((p) => ids.includes(p.id));
  return list.length ? <ul className="grid grid-cols-2 gap-x-3.5 gap-y-10 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">{list.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}</ul> : <Empty title="Nothing saved yet" body="Tap the heart on anything you’d like to remember."><Link href="/shop" className="btn btn-ink"><T>Browse the shop</T></Link></Empty>;
}
export function CompareTable() {
  const t = useT();
  const ids = useShop((s) => s.compare), ready = useHydrated(), [items, setItems] = useState<ProductDetail[] | null>(null), [err, setErr] = useState("");
  useEffect(() => { if (!ready) return; (async () => { try { const r = await api(`/api/products?ids=${ids.join(",")}`); setItems(await Promise.all((r.items as P[]).map((p) => api<ProductDetail>(`/api/products/${p.slug}`)))); } catch (e) { setErr((e as Error).message); } })(); }, [ids, ready]);
  if (err) return <Empty title="We couldn’t load the comparison" body={err} />;
  if (!items) return <Loading />;
  if (!items.length) return <Empty title="Choose products to compare" body="Use the compare button on any product, up to four at a time."><Link href="/shop" className="btn btn-ink"><T>Browse the shop</T></Link></Empty>;
  const rows: [string, (p: ProductDetail) => React.ReactNode][] = [
    ["Price", (p) => <Price price={p.price} now={p.now} />], ["Rating", (p) => (p.reviews ? <span className="flex items-center gap-2"><Stars value={p.rating} />{p.rating}</span> : <T>No reviews yet</T>)], ["Brand", (p) => p.brand], ["Skin type", (p) => p.skinTypes.join(", ")], ["Sizes", (p) => p.variants.map((v) => v.name).join(", ")],
    ["Ingredients", (p) => p.ingredients.map((i) => i.name).join(", ") || "None"], ["Benefits", (p) => <ul className="space-y-1.5">{p.benefits.map((b) => <li key={b}><T>{b}</T></li>)}</ul>], ["Availability", (p) => { const s = stockLabel(p.variants.reduce((n, v) => n + v.stock, 0)); return <span className={s.tone}><T>{s.text}</T></span>; }],
  ];
  return (
    <div className="overflow-x-auto pb-4" tabIndex={0} role="region" aria-label={t("Comparison table")}><table className="w-full border-collapse text-left align-top" style={{ minWidth: `${8 + items.length * 13}rem` }}>
      <thead><tr><td className="w-32" />{items.map((p) => <th key={p.id} scope="col" className="p-3 align-top font-normal"><Link href={`/product/${p.slug}`} className="relative block aspect-4/5 max-w-60 overflow-hidden rounded-2xl bg-ivory">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="240px" className="object-cover" />}</Link><span className="mt-3 block font-serif text-lg leading-snug">{p.name}</span><span className="mt-3 flex gap-2"><button className="btn btn-ink min-h-10 px-4" onClick={() => useUi.getState().set({ quick: p.slug })}><T>Choose</T></button><button className="btn min-h-10 px-3" onClick={() => useShop.getState().toggleCompare(p.id)}><T>Remove</T></button></span></th>)}</tr></thead>
      <tbody>{rows.map(([t, f]) => <tr key={t} className="border-t border-line"><th scope="row" className="py-4 pr-3 align-top text-sm font-medium text-smoke"><T>{t}</T></th>{items.map((p) => <td key={p.id} className="p-3 py-4 align-top">{f(p)}</td>)}</tr>)}</tbody></table></div>
  );
}
