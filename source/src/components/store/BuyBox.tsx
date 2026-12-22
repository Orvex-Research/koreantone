"use client";
import { T } from "@/components/I18n";
import { useLabels } from "../Brand";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProductCard as P } from "@/lib/catalog";
import { useShop, useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import { Qty } from "../ui";
import { addToBag, Price, stockLabel, WishButton } from "./ProductCard";

export function BuyBox({ p, onDone }: { p: P; onDone?: () => void }) {
  const labels = useLabels();
  const router = useRouter(), ui = useUi.getState();
  const [vid, setVid] = useState((p.variants.find((v) => v.stock > 0) ?? p.variants[0])?.id), [qty, setQty] = useState(1);
  const v = p.variants.find((x) => x.id === vid);
  const inBag = useShop((s) => s.lines.find((l) => l.variantId === vid)?.quantity ?? 0);
  if (!v) return <p className="text-bad"><T>{"This product isn’t available at the moment."}</T></p>;
  const s = stockLabel(v.stock, v.low), room = Math.min(20, v.stock) - inBag, off = p.now < p.price;
  const add = () => {
    if (qty > room) { ui.say(inBag ? `You already have ${inBag} in your bag, and ${v.stock} are available` : `Only ${v.stock} are available`, true); return false; }
    addToBag(p, v, qty);
    return true;
  };
  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-baseline gap-3"><Price price={p.price + v.delta} now={p.now + v.delta} className="text-2xl" />{off && <span className="rounded-full bg-blush px-2.5 py-1 text-xs font-semibold text-clay-deep"><T>Save</T> {Math.round((1 - p.now / p.price) * 100)}%</span>}</p>
      {(p.variants.length > 1 || v.swatch) && (
        <fieldset>
          <legend className="mb-2.5 text-sm">{v.swatch ? <T>{"Shade"}</T> : <T>{"Size"}</T>}: <span className="font-semibold">{v.name}</span></legend>
          <div className="flex flex-wrap gap-2.5">
            {p.variants.map((o) => (
              <label key={o.id} className={cx("relative cursor-pointer", o.stock <= 0 && "opacity-45")}>
                <input type="radio" name={`v-${p.id}`} className="peer sr-only" checked={o.id === vid} onChange={() => { setVid(o.id); setQty(1); }} />
                {o.swatch ? <span title={o.name} className="block size-11 rounded-full border-4 border-white ring-1 ring-line transition peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2" style={{ background: o.swatch }} />
                  : <span className="block rounded-full border border-line px-5 py-2.5 text-sm font-medium transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2">{o.name}</span>}
                <span className="sr-only">{o.name}{o.stock <= 0 ? <T>{", sold out"}</T> : ""}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p className={cx("flex items-center gap-2 text-sm font-medium", s.tone)}><span className="size-1.5 rounded-full bg-current" /><T>{s.text}</T></p>
      <div className="flex flex-wrap items-center gap-3">
        <Qty value={qty} onChange={setQty} max={Math.max(1, v.stock)} />
        <button type="button" disabled={v.stock <= 0} onClick={() => { if (add()) { onDone?.(); ui.set({ bag: true }); } }} className="btn btn-ink flex-1">{v.stock <= 0 ? <T>{"Sold out"}</T> : labels.addToBag}</button>
        <WishButton p={p} className="size-12 border border-line hover:bg-blush" />
      </div>
      {v.stock > 0 && <button type="button" onClick={() => { if (inBag >= qty || add()) { onDone?.(); router.push("/checkout"); } }} className="btn btn-line w-full">{labels.buyNow}</button>}
    </div>
  );
}
