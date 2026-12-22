"use client";
import { T, useT } from "@/components/I18n";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { cx, SKIN_TYPES } from "@/lib/format";
import { CloseButton, Dialog, Spinner } from "../ui";

const SORTS = { featured: "Featured", newest: "Newest", best: "Best selling", rating: "Top rated", "price-asc": "Price, low to high", "price-desc": "Price, high to low" };
export function Filters({ total, brands, categories, path }: { total: number; brands: { name: string; slug: string }[]; categories: { name: string; slug: string }[]; path: string }) {
  const t = useT();
  const sp = useSearchParams(), router = useRouter(), [open, setOpen] = useState(false), [busy, start] = useTransition();
  const get = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const push = (fn: (s: URLSearchParams) => void) => { const s = new URLSearchParams(sp); s.delete("page"); fn(s); start(() => router.push(`${path}${s.size ? `?${s}` : ""}`, { scroll: false })); };
  const flip = (k: string, v: string) => push((s) => { const x = get(k), n = x.includes(v) ? x.filter((y) => y !== v) : [...x, v]; if (n.length) s.set(k, n.join(",")); else s.delete(k); });
  const put = (k: string, v: string) => push((s) => { if (v) s.set(k, v); else s.delete(k); });
  const chips = [
    ...(sp.get("q") ? [{ k: "q", v: "", t: `“${sp.get("q")}”` }] : []), ...(sp.get("category") ? [{ k: "category", v: "", t: categories.find((c) => c.slug === sp.get("category"))?.name ?? "Category" }] : []),
    ...get("brand").map((v) => ({ k: "brand", v, t: brands.find((b) => b.slug === v)?.name ?? v })), ...get("skin").map((v) => ({ k: "skin", v, t: `${v} skin` })),
    ...(sp.get("min") ? [{ k: "min", v: "", t: `From ৳${sp.get("min")}` }] : []), ...(sp.get("max") ? [{ k: "max", v: "", t: `Up to ৳${sp.get("max")}` }] : []),
    ...(sp.get("sale") ? [{ k: "sale", v: "", t: "On sale" }] : []), ...(sp.get("stock") ? [{ k: "stock", v: "", t: "In stock" }] : []),
  ];
  const Pill = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => <button type="button" aria-pressed={on} onClick={onClick} className={cx("min-h-11 rounded-full border px-4.5 text-sm transition", on ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{children}</button>;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-3 border-b border-line pb-5">
        <button type="button" onClick={() => setOpen(true)} className="btn btn-line min-h-11"><SlidersHorizontal size={16} /><T>Filters</T>{chips.length ? ` (${chips.length})` : ""}</button>
        <p className="flex items-center gap-2 text-sm text-smoke" aria-live="polite">{busy ? <><Spinner size={15} /><T>Updating</T></> : <T>{`${total} ${total === 1 ? "product" : "products"}`}</T>}</p>
        <label className="ml-auto flex items-center gap-2 text-sm"><span className="sr-only sm:not-sr-only"><T>Sort by</T></span><select value={sp.get("sort") ?? "featured"} onChange={(e) => put("sort", e.target.value === "featured" ? "" : e.target.value)} className="min-h-11 rounded-full border border-line bg-white px-4">{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select></label>
        {chips.length > 0 && <div className="flex w-full flex-wrap gap-2">{chips.map((c) => <button key={c.k + c.v} type="button" aria-label={`Remove filter ${c.t}`} onClick={() => (c.v ? flip(c.k, c.v) : put(c.k, ""))} className="flex min-h-10 items-center gap-1.5 rounded-full bg-blush px-4 text-sm"><T>{c.t}</T><X size={14} /></button>)}<button type="button" onClick={() => start(() => router.push(path, { scroll: false }))} className="min-h-10 px-3 text-sm font-semibold"><T>Clear all</T></button></div>}
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Filters" side="right">
        <div className="flex min-h-full flex-col">
          <div className="flex items-center justify-between px-6 pt-5"><h2 className="text-2xl tracking-tight"><T>Filters</T></h2><CloseButton onClick={() => setOpen(false)} /></div>
          <div className="flex-1 space-y-8 px-6 py-6">
            {categories.length > 0 && <Group t="Category">{categories.map((c) => <Pill key={c.slug} on={sp.get("category") === c.slug} onClick={() => put("category", sp.get("category") === c.slug ? "" : c.slug)}><T>{c.name}</T></Pill>)}</Group>}
            {brands.length > 0 && <Group t="Brand">{brands.map((b) => <Pill key={b.slug} on={get("brand").includes(b.slug)} onClick={() => flip("brand", b.slug)}>{b.name}</Pill>)}</Group>}
            <Group t="Skin type">{SKIN_TYPES.map((s) => <Pill key={s} on={get("skin").includes(s)} onClick={() => flip("skin", s)}><T>{s}</T></Pill>)}</Group>
            <form key={`${sp.get("min")}-${sp.get("max")}`} onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); push((s) => { for (const k of ["min", "max"]) { const v = String(d.get(k) ?? "").replace(/\D/g, ""); if (v) s.set(k, v); else s.delete(k); } }); }}>
              <p className="mb-3 font-serif text-lg"><T>{"Price (৳)"}</T></p>
              <div className="flex items-center gap-3"><input name="min" inputMode="numeric" aria-label={t("Lowest price")} placeholder={t("From")} defaultValue={sp.get("min") ?? ""} className="field" /><input name="max" inputMode="numeric" aria-label={t("Highest price")} placeholder={t("To")} defaultValue={sp.get("max") ?? ""} className="field" /><button className="btn btn-soft"><T>Apply</T></button></div>
            </form>
            <Group t="Show only"><Pill on={!!sp.get("stock")} onClick={() => put("stock", sp.get("stock") ? "" : "1")}><T>In stock</T></Pill><Pill on={!!sp.get("sale")} onClick={() => put("sale", sp.get("sale") ? "" : "1")}><T>On sale</T></Pill></Group>
          </div>
          <div className="sticky bottom-0 border-t border-line bg-white p-5"><button className="btn btn-ink w-full" onClick={() => setOpen(false)}><T>{`Show ${total} ${total === 1 ? "product" : "products"}`}</T></button></div>
        </div>
      </Dialog>
    </>
  );
}
const Group = ({ t, children }: { t: string; children: React.ReactNode }) => <fieldset><legend className="mb-3 font-serif text-lg"><T>{t}</T></legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;
