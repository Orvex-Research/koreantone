"use client";
import { useState } from "react";
import { Check, Heart, Search, ShoppingBag } from "lucide-react";
import { cx } from "@/lib/format";
import { DEFAULT_THEME, PRESETS, themeColors, type Theme } from "@/lib/theme";
import { FormError, Labelled, Spinner, TextField } from "../ui";
import { useAct } from "./client";
import { MediaInput, Toggle } from "./FieldForm";
import { Card } from "./kit";

type B = Theme & { logo: string | null; logoLight: string | null; icon: string | null; headerOn: boolean; footerOn: boolean; footerLogo: string | null; bottomOn: boolean; bottomImage: string | null; logoHeight: number; labelLine1: string; labelLine2: string };
const KEYS: [keyof Theme, string, string][] = [["primary", "Main pale colour", "Hero, bag buttons, banners"], ["secondary", "Second pale colour", "Cards and quiet sections"], ["accent", "Accent", "Links, stars, highlights"], ["gold", "Gold", "Fine lines and admin highlights"], ["ink", "Dark", "Text, buttons, footer, admin menu"], ["muted", "Muted", "Secondary text and borders"]];
/** Text and links are darkened automatically when a colour would be hard to read, so any choice is safe. */
export function Appearance({ value, name }: { value: B; name: string }) {
  const [v, setV] = useState(value), a = useAct(), put = (p: Partial<B>) => setV((x) => ({ ...x, ...p })), c = themeColors(Object.fromEntries(KEYS.map(([k]) => [k, /^#[0-9a-f]{6}$/i.test(v[k]) ? v[k] : DEFAULT_THEME[k]])) as Theme);
  const vars = Object.fromEntries(Object.entries(c).map(([k, x]) => [`--color-${k}`, x])) as React.CSSProperties;
  const Mark = ({ dark }: { dark?: boolean }) => {
    const src = dark ? v.logoLight ?? v.logo : v.logo;
    return src ? <img src={src} alt={name} style={{ height: v.logoHeight, maxWidth: 170, objectFit: "contain", ...(dark && !v.logoLight && { filter: "brightness(0) invert(1)" }) }} /> : <span className="font-serif text-xl tracking-tight">{name}</span>;
  };
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void a.run("/api/admin/settings", "PUT", { key: "brand", value: v }, "Logo and colours saved"); }} className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
      <div className="space-y-5">
        <Card title="Logo">
          <p className="-mt-2 mb-5 text-sm text-smoke">A PNG or SVG with a transparent background looks best. Without a logo, the store name is written out.</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <div role="group" aria-label="Logo"><p className="mb-2 text-sm font-medium">Logo</p><MediaInput kind="image" contain value={v.logo} onChange={(logo) => put({ logo })} /></div>
            <div role="group" aria-label="Logo for dark backgrounds"><p className="mb-2 text-sm font-medium">Logo for dark backgrounds</p><MediaInput kind="image" contain dark value={v.logoLight} onChange={(logoLight) => put({ logoLight })} /><p className="mt-2 text-sm text-smoke">Optional. Without it, a white copy of your logo is made.</p></div>
            <div role="group" aria-label="Browser tab icon"><p className="mb-2 text-sm font-medium">Browser tab icon</p><MediaInput kind="image" contain value={v.icon} onChange={(icon) => put({ icon })} /><p className="mt-2 text-sm text-smoke">Square. Google shows it beside your results.</p></div>
            <Labelled label={`Logo height: ${v.logoHeight}px`} required error={a.fields.logoHeight}>{(p) => <input {...p} type="range" min={16} max={72} value={v.logoHeight} onChange={(e) => put({ logoHeight: +e.target.value })} className="w-full accent-clay-deep" />}</Labelled>
          </div>
        </Card>
        <Card title="Where the logo shows">
          <p className="-mt-2 mb-5 text-sm text-smoke">Each place can be switched off, and the footer can have its own picture. Empty borders around a logo are cut away by themselves, so it sits exactly in line.</p>
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4"><span><span className="block font-medium">Top of the page</span><span className="block text-sm text-smoke">Uses the logo above</span></span><Toggle on={v.headerOn} label="Logo at the top" onChange={(headerOn) => put({ headerOn })} /></div>
            <div className="border-t border-line pt-6"><div className="flex items-center justify-between gap-4"><span><span className="block font-medium">Footer</span><span className="block text-sm text-smoke">Without its own picture, the logo for dark backgrounds is shown</span></span><Toggle on={v.footerOn} label="Logo in the footer" onChange={(footerOn) => put({ footerOn })} /></div>{v.footerOn && <div role="group" aria-label="Footer logo" className="mt-4"><MediaInput kind="image" contain dark value={v.footerLogo} onChange={(footerLogo) => put({ footerLogo })} /></div>}</div>
            <div className="border-t border-line pt-6"><div className="flex items-center justify-between gap-4"><span><span className="block font-medium">Large mark at the very bottom</span><span className="block text-sm text-smoke">Without a picture, the store name is written out. The word is under Pages &amp; menus</span></span><Toggle on={v.bottomOn} label="Large mark at the bottom" onChange={(bottomOn) => put({ bottomOn })} /></div>{v.bottomOn && <div role="group" aria-label="Large bottom picture" className="mt-4"><MediaInput kind="image" contain dark value={v.bottomImage} onChange={(bottomImage) => put({ bottomImage })} /></div>}</div>
          </div>
        </Card>
        <Card title="Colours">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(PRESETS).map(([k, { name: n, about, ...t }]) => { const on = KEYS.every(([x]) => v[x].toLowerCase() === t[x]); return <button key={k} type="button" aria-pressed={on} onClick={() => put(t)} className={cx("rounded-2xl border p-3 text-left transition hover:border-clay", on ? "border-ink ring-1 ring-ink" : "border-line")}><span className="flex h-12 overflow-hidden rounded-xl">{[t.primary, t.secondary, t.accent, t.gold, t.ink].map((x, i) => <span key={i} className="flex-1" style={{ background: x }} />)}</span><span className="mt-2.5 flex items-center justify-between font-medium">{n}{on && <Check size={16} />}</span><span className="block text-sm text-smoke">{about}</span></button>; })}</div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{KEYS.map(([k, l, h]) => <Labelled key={k} label={l} required help={h} error={a.fields[k]}>{(p) => <span className="flex gap-2"><input type="color" aria-label={`${l} picker`} value={/^#[0-9a-f]{6}$/i.test(v[k]) ? v[k] : "#000000"} onChange={(e) => put({ [k]: e.target.value })} className="field h-12 w-14 shrink-0 p-1!" /><input {...p} value={v[k]} maxLength={7} spellCheck={false} onChange={(e) => put({ [k]: e.target.value.trim() })} className="field px-3! tabular-nums" /></span>}</Labelled>)}</div>
        </Card>
        <Card title="Text on 3D bottles"><p className="-mt-2 mb-5 text-sm text-smoke">Two small lines printed near the base of every built-in 3D shape.</p><div className="grid gap-4 sm:grid-cols-2"><TextField label="First line" maxLength={40} value={v.labelLine1} onChange={(e) => put({ labelLine1: e.target.value })} /><TextField label="Second line" maxLength={40} value={v.labelLine2} onChange={(e) => put({ labelLine2: e.target.value })} /></div></Card>
      </div>
      <div className="space-y-4 xl:sticky xl:top-8">
        <section aria-label="Preview" style={vars} className="overflow-hidden rounded-[22px] border border-line bg-white text-ink shadow-soft">
          <p className="lacquer px-4 py-1.5 text-center text-xs text-white">Preview</p>
          <div className="flex items-center justify-between gap-3 px-5 py-3"><Mark /><span className="flex gap-3"><Search size={17} /><Heart size={17} /><ShoppingBag size={17} /></span></div>
          <div className="aurora relative overflow-hidden px-6 py-10 text-center"><div className="relative"><p className="font-serif text-4xl font-light leading-none tracking-[-0.04em]">Quiet<br />radiance</p><p className="mx-auto mt-3 max-w-60 text-sm">The hero, in your colours.</p><div className="mt-5 flex justify-center gap-2"><span className="btn btn-ink min-h-10 px-4 text-sm">Shop now</span><span className="btn btn-line min-h-10 px-4 text-sm">Explore</span></div></div></div>
          <div className="grid grid-cols-2 gap-3 p-5">{["bg-ivory", "bg-blush"].map((x, i) => <div key={x}><div className={cx("grid aspect-5/4 place-items-center rounded-2xl", x)}><span className="size-10 rounded-full bg-clay" /></div><p className="mt-2 text-sm text-smoke">{i ? "Velvet" : "Dew"}</p><p className="font-serif">{i ? "Lip colour" : "Serum"}</p><p className="text-sm font-semibold text-clay-deep">★★★★★</p></div>)}</div>
          <div className="lacquer p-5 text-white"><div className="gilt mb-4 h-px" /><Mark dark /><div className="mt-4 flex gap-2 text-sm"><span className="gilt rounded-xl px-3 py-1.5 font-semibold text-ink">Dashboard</span><span className="px-3 py-1.5 text-white/75">Orders</span></div></div>
        </section>
        <FormError>{a.error}</FormError>
        <button className="btn btn-ink w-full" disabled={a.busy}>{a.busy && <Spinner />}Save logo and colours</button>
      </div>
    </form>
  );
}
