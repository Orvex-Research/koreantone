"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MapPin, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { cx } from "@/lib/format";
import type { ModelValues } from "@/lib/model3d";
import { MODEL_SHAPES, type ModelConfig } from "../three/ProductModel";
import { Safe3D } from "../three/Safe3D";
import { FormError, Labelled, Spinner, TextField } from "../ui";
import { useAct } from "./client";
import { MediaInput, PickList, Toggle, type Option } from "./FieldForm";
import { Card, Head } from "./kit";
const Viewer3D = dynamic(() => import("../three/Viewer3D"), { ssr: false }), PosterCanvas = dynamic(() => import("../three/HeroScene").then((m) => m.PosterCanvas), { ssr: false });

const blank: ModelValues = { name: "", shape: "dropper", tint: "#dc927c", cap: "#c08a6a", url: null, labelTitle: "", labelBrand: "", labelImage: null, scale: 1, rotX: 0, rotY: 0, rotZ: 0, offsetY: 0, light: 1, spin: 0, bg: "#f6e2dc", spots: [], poster: null, productIds: [], hero: false };
type Num = "scale" | "rotX" | "rotY" | "rotZ" | "offsetY" | "light" | "spin";
const SLIDERS: [Num, string, number, number, number, string][] = [["scale", "Size", 0.4, 1.8, 0.05, "×"], ["offsetY", "Height", -1.2, 1.2, 0.05, ""], ["rotY", "Turn", -180, 180, 1, "°"], ["rotX", "Tip forward", -180, 180, 1, "°"], ["rotZ", "Lean", -180, 180, 1, "°"], ["light", "Light", 0.4, 2, 0.05, "×"], ["spin", "Spin by itself", 0, 3, 0.1, ""]];

export function ModelStudio({ id, value, products, store, logo }: { id?: string; value?: ModelValues; products: Option[]; store: string; logo: string | null }) {
  const [v, setV] = useState(value ?? blank), [placing, setPlacing] = useState(false), [busy, setBusy] = useState(false), a = useAct(), r = useRouter(), shoot = useRef<(() => Promise<Blob | null>) | null>(null), e = a.fields;
  const put = (p: Partial<ModelValues>) => setV((x) => ({ ...x, ...p })), spot = (i: number, p: Partial<ModelValues["spots"][number]>) => put({ spots: v.spots.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const m: ModelConfig = { shape: v.shape, tint: v.tint, cap: v.cap, url: v.url, name: v.labelTitle || v.name || "Your product", brand: v.labelBrand || store, labelImage: v.labelImage, scale: v.scale, turn: [v.rotX, v.rotY, v.rotZ], y: v.offsetY, light: v.light, spin: v.spin, bg: v.bg };
  async function save() {
    setBusy(true);
    let poster = v.poster;
    // The picture shown while 3D loads. If it can't be taken here, the old one stays.
    try { const b = await shoot.current?.(); if (b && b.size > 4000) { const f = new FormData(); f.append("files", new File([b], "3d-poster.png", { type: "image/png" })); poster = (await api<{ items: { url: string }[] }>("/api/admin/media", "POST", f)).items[0]!.url; } } catch { /* keep the old picture */ }
    const body = { ...v, name: v.name, poster };
    if (await a.run("/api/admin/studio", id ? "PUT" : "POST", id ? { ...body, id } : body, "3D model saved", (x) => { if (!id) r.push(`/admin/studio/${x.id}`); })) put({ poster });
    setBusy(false);
  }
  return (
    <form noValidate onSubmit={(x) => { x.preventDefault(); void save(); }}>
      <Head title={id ? v.name || "3D model" : "New 3D model"}><Link href="/admin/studio" className="btn btn-soft">All models</Link><button className="btn btn-ink" disabled={busy}>{busy && <Spinner />}Save model</button></Head>
      <FormError>{a.error && <>{a.error}{Object.values(e).length > 0 && <span className="block">{[...new Set(Object.values(e))].join(". ")}</span>}</>}</FormError>
      <div className="mt-4 grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5 xl:sticky xl:top-8">
          <Safe3D asked key={v.url ?? "shape"} className={cx("h-[26rem] overflow-hidden rounded-[28px] border border-line shadow-soft md:h-[40rem]", placing && "ring-2 ring-clay-deep")} fallback={<p className="grid size-full place-items-center p-8 text-center text-smoke">{v.url ? "This file can't be shown. Export it again as GLB 2.0 with textures embedded." : "This browser can't show 3D. You can still save, or open this page on another device."}</p>}>
            <Viewer3D model={m} spots={v.spots} className="size-full" onPlace={placing ? (at) => { put({ spots: [...v.spots, { title: `Marker ${v.spots.length + 1}`, text: "", at }] }); setPlacing(false); } : undefined} />
            <PosterCanvas key={v.url ?? v.shape} model={m} onReady={(f) => { shoot.current = f; }} />
          </Safe3D>
          <Card title="Markers" action={<button type="button" aria-pressed={placing} disabled={v.spots.length >= 8} className={cx("btn min-h-11", placing ? "btn-ink" : "btn-soft")} onClick={() => setPlacing(!placing)}><MapPin size={16} />{placing ? "Click the model" : "Add marker"}</button>}>
            {v.spots.length ? <ol className="space-y-3">{v.spots.map((s, i) => <li key={i} className="grid gap-2 rounded-2xl bg-ivory p-3"><div className="flex gap-2"><input aria-label={`Marker ${i + 1} title`} value={s.title} maxLength={80} onChange={(x) => spot(i, { title: x.target.value })} className="field py-2.5!" /><button type="button" aria-label={`Remove marker ${i + 1}`} className="grid size-11 shrink-0 place-items-center" onClick={() => put({ spots: v.spots.filter((_, k) => k !== i) })}><Trash2 size={16} /></button></div><textarea aria-label={`Marker ${i + 1} text`} placeholder="What should shoppers know about this part?" rows={2} maxLength={300} value={s.text} onChange={(x) => spot(i, { text: x.target.value })} className="field" /></li>)}</ol> : <p className="text-smoke">Markers are dots shoppers tap to read about a part. On product pages, a model without markers shows the benefits and how to use it.</p>}
          </Card>
        </div>
        <div className="space-y-5">
          <Card title="Model"><div className="space-y-4">
            <TextField label="Name" required value={v.name} error={e.name} onChange={(x) => put({ name: x.target.value })} />
            <div role="group" aria-label="Your own 3D file"><p className="mb-2 text-sm font-medium">Your own 3D file</p><MediaInput kind="model" value={v.url} onChange={(url) => put({ url, spots: [] })} /><p className="mt-2 text-sm text-smoke">GLB, up to 40 MB. Under 5 MB opens quickly on phones.</p></div>
            {!v.url && <><Labelled label="Or a built-in shape" required>{(p) => <select {...p} className="field" value={v.shape} onChange={(x) => put({ shape: x.target.value as ModelValues["shape"], spots: [] })}>{Object.entries(MODEL_SHAPES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</Labelled>
              <div className="grid grid-cols-2 gap-3"><Labelled label="Product colour" required>{(p) => <input {...p} type="color" className="field h-12 p-1!" value={v.tint} onChange={(x) => put({ tint: x.target.value })} />}</Labelled><Labelled label="Cap colour" required>{(p) => <input {...p} type="color" className="field h-12 p-1!" value={v.cap} onChange={(x) => put({ cap: x.target.value })} />}</Labelled></div></>}
            <Labelled label="Background" required>{(p) => <input {...p} type="color" className="field h-12 p-1!" value={v.bg} onChange={(x) => put({ bg: x.target.value })} />}</Labelled>
          </div></Card>
          {!v.url && <Card title="Label"><div className="space-y-4"><TextField label="Product name on the label" maxLength={60} help="Empty uses the product's name" value={v.labelTitle} onChange={(x) => put({ labelTitle: x.target.value })} /><TextField label="Brand on the label" maxLength={40} help="Empty uses the product's brand" value={v.labelBrand} onChange={(x) => put({ labelBrand: x.target.value })} /><div role="group" aria-label="Logo on the label"><p className="mb-2 text-sm font-medium">Logo on the label</p><MediaInput kind="image" contain value={v.labelImage} onChange={(labelImage) => put({ labelImage })} />{logo && v.labelImage !== logo && <button type="button" className="mt-2 text-sm underline underline-offset-4" onClick={() => put({ labelImage: logo })}>Use the store logo</button>}</div></div></Card>}
          <Card title="Position and light" action={<button type="button" className="text-sm underline underline-offset-4" onClick={() => put({ scale: 1, rotX: 0, rotY: 0, rotZ: 0, offsetY: 0, light: 1, spin: 0 })}>Reset</button>}><div className="space-y-4">{SLIDERS.map(([k, l, min, max, step, u]) => <label key={k} className="block text-sm"><span className="mb-1.5 flex justify-between font-medium">{l}<span className="tabular-nums text-smoke">{+v[k].toFixed(2)}{u}</span></span><input type="range" min={min} max={max} step={step} value={v[k]} onChange={(x) => put({ [k]: +x.target.value })} className="w-full accent-clay-deep" /></label>)}</div></Card>
          <Card title="Where it shows"><div className="space-y-5"><div className="flex items-center justify-between gap-4 rounded-2xl bg-ivory px-4 py-3"><span className="text-sm font-medium">Homepage hero</span><Toggle on={v.hero} label="Homepage hero" onChange={(hero) => put({ hero })} /></div><Labelled label="Products">{(p) => <PickList id={p.id} value={v.productIds} options={products} onChange={(productIds) => put({ productIds })} />}</Labelled><p className="text-sm text-smoke">To add it to the homepage 3D viewer, open that section in the <Link href="/admin/homepage" className="underline underline-offset-4">homepage builder</Link>.</p></div></Card>
        </div>
      </div>
    </form>
  );
}
