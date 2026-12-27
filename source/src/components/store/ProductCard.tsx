"use client";
import { T } from "@/components/I18n";
import Image from "next/image";
import Link from "next/link";
import { GitCompareArrows, Heart, Plus } from "lucide-react";
import type { ProductCard as P } from "@/lib/catalog";
import { track, toggleWish, useShop, useUi } from "@/lib/client";
import { cx, taka } from "@/lib/format";
import { Stars } from "../ui";
import { useLabels } from "../Brand";

export const Price = ({ price, now, className }: { price: number; now: number; className?: string }) => (
  <span className={cx("tabular-nums", className)}><span className="font-semibold">{taka(now)}</span>{now < price && <> <s className="ml-1 font-normal text-smoke"><span className="sr-only"><T>Was</T> </span>{taka(price)}</s></>}</span>
);
export function stockLabel(stock: number, low = 5) {
  return stock <= 0 ? { text: "Sold out", tone: "text-bad" } : stock <= low ? { text: `Only ${stock} left`, tone: "text-warn" } : { text: "In stock", tone: "text-good" };
}
export function addToBag(p: { name: string; now: number }, v: { id: string; sku: string; delta: number }, quantity = 1) {
  useShop.getState().add({ variantId: v.id, quantity });
  const value = (p.now + v.delta) * quantity;
  track("AddToCart", { content_ids: [v.sku], content_name: p.name, content_type: "product", contents: [{ id: v.sku, quantity }], currency: "BDT", value });
}
export function WishButton({ p, className, size = 18 }: { p: Pick<P, "id" | "name" | "now" | "variants">; className?: string; size?: number }) {
  const on = useShop((s) => s.wish.includes(p.id));
  return <button type="button" aria-pressed={on} aria-label={on ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`} onClick={() => toggleWish(p.id, p.name, p.variants[0]?.sku, p.now)} className={cx("grid place-items-center rounded-full transition active:scale-90", className)}><Heart size={size} fill={on ? "currentColor" : "none"} className={on ? "text-clay-deep" : ""} /></button>;
}

export function ProductCard({ p, priority, sizes = "(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw" }: { p: P; priority?: boolean; sizes?: string }) {
  const { set, say } = useUi.getState(), labels = useLabels();
  const compared = useShop((s) => s.compare.includes(p.id));
  const stock = p.variants.reduce((s, v) => s + v.stock, 0), off = p.now < p.price ? Math.round((1 - p.now / p.price) * 100) : 0;
  const single = p.variants.length === 1;
  const lab = stockLabel(stock, p.variants[0]?.low);
  return (
    <article className="group relative">
      <div className="relative aspect-4/5 overflow-hidden rounded-[22px] bg-ivory">
        <Link href={`/product/${p.slug}`} className="absolute inset-0" tabIndex={-1} aria-hidden>
          {p.images[0] && <Image src={p.images[0].url} alt={p.name} fill sizes={sizes} priority={priority} className="object-cover transition duration-[1200ms] ease-silk group-hover:scale-[1.06]" />}
          {p.images[1] && <Image src={p.images[1].url} alt={p.name} fill sizes={sizes} loading="lazy" className="hidden object-cover opacity-0 transition duration-700 group-hover:opacity-100 hover-none:hidden md:block" />}
        </Link>
        <div data-over className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5 text-xs font-semibold">
          {off > 0 && <span className="rounded-full bg-ink px-2.5 py-1 text-white"><T v={{ n: off }}>{"{n}% off"}</T></span>}
          {p.isNew && <span className="rounded-full bg-white/90 px-2.5 py-1"><T>New</T></span>}
        </div>
        <div data-over className="absolute right-2 top-2 flex flex-col gap-1.5">
          <WishButton p={p} className="size-10 bg-white/85 backdrop-blur" />
          <button type="button" aria-pressed={compared} aria-label={`Compare ${p.name}`} onClick={() => { if (!useShop.getState().toggleCompare(p.id)) say("You can compare up to four products", true); }}
            className={cx("hidden size-10 place-items-center rounded-full backdrop-blur transition md:grid", compared ? "bg-ink text-white" : "bg-white/85 opacity-0 focus-visible:opacity-100 group-hover:opacity-100")}><GitCompareArrows size={17} /></button>
        </div>
        <button type="button" onClick={() => set({ quick: p.slug })} className="absolute inset-x-3 bottom-3 hidden min-h-11 translate-y-3 rounded-full bg-white/85 text-sm font-semibold opacity-0 backdrop-blur transition duration-500 ease-silk focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 md:block">{labels.quickView}</button>
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="text-[0.8rem] text-smoke">{p.brand}</p>
          <h3 className="mt-0.5 text-[1.02rem] leading-snug tracking-tight"><Link href={`/product/${p.slug}`}>{p.name}</Link></h3>
          <Price price={p.price} now={p.now} className="mt-1 block text-[0.92rem]" />
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            {p.reviews > 0 && <span className="flex items-center gap-1.5"><Stars value={p.rating} size={12} /><span className="text-smoke">{p.reviews}</span></span>}
            {stock <= (p.variants[0]?.low ?? 5) && <span className={lab.tone}><T>{lab.text}</T></span>}
          </div>
        </div>
        <button type="button" disabled={stock <= 0} aria-label={single ? `Add ${p.name} to bag` : `Choose an option for ${p.name}`}
          onClick={() => { if (!single) return set({ quick: p.slug }); addToBag(p, p.variants[0]!); set({ bag: true }); }}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-blush transition hover:bg-ink hover:text-white disabled:opacity-40"><Plus size={18} /></button>
      </div>
    </article>
  );
}
