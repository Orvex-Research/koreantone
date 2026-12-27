"use client";
import Image from "next/image";
import Link from "next/link";
import { useUi } from "@/lib/client";
import type { ProductCard as P } from "@/lib/catalog";
import { useLabels } from "../Brand";
import { T } from "../I18n";
import { Price, addToBag, stockLabel, WishButton } from "../store/ProductCard";
import { Stars } from "../ui";
import { Fade, Reveal } from "./anim";

/** The first products after the film: few words, large pictures, and into the bag with one press. */
export function Pieces({ title, items }: { title: string; items: P[] }) {
  const set = useUi((s) => s.set), labels = useLabels();
  return <section className="pieces relative"><div className="shell pb-14 pt-16 md:pb-24 md:pt-28">
    <div className="mb-9 text-center md:mb-14"><Reveal text={title} className="display-lg" /><Fade className="mt-4"><Link href="/shop" className="link font-semibold"><T>See all products</T></Link></Fade></div>
    <ul className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-4 md:gap-x-6 md:gap-y-14">{items.map((p) => { const v = p.variants[0], left = p.variants.reduce((n, x) => n + x.stock, 0), one = p.variants.length === 1; return <li key={p.id}><article className="group flex h-full flex-col text-center">
      <div className="relative aspect-4/5 overflow-hidden rounded-[22px] bg-white/55 md:rounded-[28px]"><Link href={`/product/${p.slug}`} className="absolute inset-0" tabIndex={-1} aria-hidden>{p.images[0] && <Image src={p.images[0].url} alt={p.name} fill sizes="(min-width: 768px) 23vw, 48vw" className="object-cover transition duration-[1200ms] ease-silk group-hover:scale-[1.05]" />}</Link><div data-over className="absolute right-2 top-2"><WishButton p={p} className="size-10 bg-white/85" /></div></div>
      <div className="flex flex-1 flex-col items-center px-1 pt-4"><p className="text-[0.8rem] text-smoke">{p.brand}</p><h3 className="mt-1 font-serif text-[1.15rem] font-light leading-snug tracking-tight md:text-[1.45rem]"><Link href={`/product/${p.slug}`}>{p.name}</Link></h3>{p.reviews > 0 && <span className="mt-1.5"><Stars value={p.rating} size={12} /></span>}<Price price={p.price} now={p.now} className="mb-4 mt-1.5 block text-[0.95rem]" />
        <button type="button" disabled={left <= 0 || !v} onClick={() => { if (!one) return set({ quick: p.slug }); addToBag(p, v!); set({ bag: true }); }} aria-label={one ? `Add ${p.name} to bag` : `Choose an option for ${p.name}`} className="btn btn-ink mt-auto min-h-11 w-full max-w-52 px-3 text-[0.85rem]">{left <= 0 ? <T>{stockLabel(0).text}</T> : labels.addToBag}</button></div>
    </article></li>; })}</ul>
  </div></section>;
}
