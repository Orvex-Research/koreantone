"use client";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Banknote, MapPinned, RotateCcw, Truck } from "lucide-react";
import type { ProductCard as P } from "@/lib/catalog";
import { taka } from "@/lib/format";
import { T } from "../I18n";
import { Price, ProductCard } from "../store/ProductCard";
import { Reveal } from "./anim";
type Zone = { name: string; charge: number; eta: string };
/** What shoppers ask first, taken from the shop's own settings so it is always true. */
export function Trust({ zones, cod, days }: { zones: Zone[]; cod: boolean; days: number }) {
  const near = [...zones].sort((a, b) => a.charge - b.charge)[0];
  const rows = [cod && { I: Banknote, t: "Cash on Delivery", s: "Pay when it reaches you" }, near && { I: Truck, t: "Delivery from {price}", v: { price: taka(near.charge) }, s: "To every district in Bangladesh" }, { I: MapPinned, t: "Follow your parcel", s: "With your phone number" }, days > 0 && { I: RotateCcw, t: "{n} days to return", v: { n: days }, s: "If it arrives damaged or wrong" }].filter(Boolean) as { I: typeof Truck; t: string; s: string; v?: Record<string, string | number> }[];
  return <section aria-label="Shopping with us" className="shell relative z-10 -mt-6 md:-mt-9"><ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[24px] bg-line shadow-soft lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">{rows.map(({ I, t, s, v }) => <li key={t} className="flex flex-col gap-2.5 bg-white p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-6"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush"><I size={19} strokeWidth={1.7} /></span><span className="min-w-0"><span className="block font-semibold leading-snug"><T v={v}>{t}</T></span><span className="mt-0.5 block text-sm leading-snug text-smoke"><T>{s}</T></span></span></li>)}</ul></section>;
}
export function Shelf({ title, items }: { title: string; items: P[] }) {
  return <section className="shell pb-6 pt-14 md:pb-10 md:pt-24"><div className="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-10"><Reveal text={title} className="display-md" /><Link href="/shop" className="link font-semibold"><T>See all products</T></Link></div><div className="grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-4 md:gap-x-5 md:gap-y-10">{items.map((p, i) => i === 0 ? <Star key={p.id} p={p} /> : <ProductCard key={p.id} p={p} />)}</div></section>;
}
/** The first product, drawn large. */
function Star({ p }: { p: P }) {
  return <article className="group relative col-span-2 row-span-2 flex min-h-[27rem] flex-col justify-end overflow-hidden rounded-[28px] bg-blush md:min-h-0 md:rounded-[36px]"><Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0">{p.images[0] && <Image src={(p.images[1] ?? p.images[0]).url} alt="" fill sizes="(min-width: 768px) 48vw, 94vw" className="object-cover transition duration-[1400ms] ease-silk group-hover:scale-105" />}</Link>
    <div className="pointer-events-none relative m-3 flex items-end justify-between gap-4 rounded-[22px] bg-white/75 p-4 backdrop-blur-md md:m-5 md:rounded-[26px] md:p-6"><div className="min-w-0"><p className="text-sm text-smoke">{p.brand}</p><h3 className="font-serif text-2xl font-light leading-tight tracking-tight md:text-[2rem]">{p.name}</h3><Price price={p.price} now={p.now} className="mt-1 block" /></div><span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform duration-500 group-hover:rotate-45"><ArrowUpRight size={19} /></span></div></article>;
}
/** Plain, useful words about the shop for people and search engines, with a way into every category. */
export function Guide({ title, text, cats, faq }: { title: string; text: string; cats: { name: string; slug: string }[]; faq: { q: string; a: string }[] }) {
  return <section className="bg-ivory"><div className="shell grid gap-10 py-16 md:grid-cols-2 md:gap-20 md:py-24"><div><h2 className="display-md"><T>{title}</T></h2><p className="mt-5 max-w-xl whitespace-pre-line text-lg leading-relaxed text-smoke"><T>{text}</T></p><ul className="mt-7 flex flex-wrap gap-2">{cats.map((c) => <li key={c.slug}><Link href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-medium transition-colors hover:bg-ink hover:text-white"><T>{c.name}</T></Link></li>)}</ul></div>
    <div className="divide-y divide-line border-y border-line">{faq.map((f, i) => <details key={f.q} open={i === 0} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-serif text-xl tracking-tight [&::-webkit-details-marker]:hidden"><T>{f.q}</T><span aria-hidden className="shrink-0 text-2xl font-light transition-transform duration-300 group-open:rotate-45">+</span></summary><p className="mt-3 leading-relaxed text-smoke"><T>{f.a}</T></p></details>)}</div></div></section>;
}
