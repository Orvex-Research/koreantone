"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Upload, X } from "lucide-react";
import type { Field } from "@/lib/fields";
import { api, useUi } from "@/lib/client";
import { cx, slugify } from "@/lib/format";
import { CloseButton, Dialog, Labelled, Spinner } from "../ui";

export type Option = { id: string; name: string };
export type Lookups = Record<string, Option[]>;
type Media = { id: string; url: string; name: string; kind: string };

export function Uploader({ onDone, accept, multiple = true, label = "Upload" }: { onDone: (m: Media[]) => void; accept?: string; multiple?: boolean; label?: string }) {
  const ref = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), say = useUi((s) => s.say);
  return <><input ref={ref} type="file" hidden multiple={multiple} accept={accept ?? "image/jpeg,image/png,image/webp,image/avif,image/svg+xml,video/mp4,video/webm,.glb"} onChange={async (e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (!files.length) return; setBusy(true); try { const fd = new FormData(); files.forEach((f) => fd.append("files", f)); const r = await api<{ items: Media[] }>("/api/admin/media", "POST", fd); onDone(r.items); say(`${r.items.length} ${r.items.length === 1 ? "file" : "files"} uploaded`); } catch (x) { say((x as Error).message, true); } setBusy(false); }} /><button type="button" className="btn btn-ink min-h-11" disabled={busy} onClick={() => ref.current!.click()}>{busy ? <Spinner /> : <Upload size={16} />}{busy ? "Uploading" : label}</button></>;
}
const ACCEPT: Record<string, string> = { image: "image/jpeg,image/png,image/webp,image/avif,image/svg+xml", video: "video/mp4,video/webm", model: ".glb" };
export function MediaPicker({ kind, open, onClose, onPick, multiple }: { kind: "image" | "video" | "model"; open: boolean; onClose: () => void; onPick: (urls: string[]) => void; multiple?: boolean }) {
  const [items, setItems] = useState<Media[] | null>(null), [sel, setSel] = useState<string[]>([]), [err, setErr] = useState("");
  useEffect(() => { if (!open) return; setSel([]); setErr(""); api<{ items: Media[]; built: Media[] }>(`/api/admin/media?kind=${kind}`).then((r) => setItems([...r.items, ...r.built])).catch((e) => setErr(e.message)); }, [open, kind]);
  const pick = (u: string) => { if (!multiple) { onPick([u]); onClose(); } else setSel((s) => (s.includes(u) ? s.filter((x) => x !== u) : [...s, u])); };
  return (
    <Dialog open={open} onClose={onClose} title="Choose media"><div className="p-5 md:p-7">
      <div className="mb-5 flex items-center gap-3"><h2 className="mr-auto text-2xl tracking-tight">Choose {kind === "image" ? "an image" : kind === "video" ? "a video" : "a 3D model"}</h2><Uploader accept={ACCEPT[kind]} multiple={!!multiple} onDone={(m) => { if (multiple) { setItems((x) => [...m, ...(x ?? [])]); setSel((s) => [...s, ...m.map((y) => y.url)]); } else { onPick([m[0]!.url]); onClose(); } }} /><CloseButton onClick={onClose} /></div>
      {err ? <p className="text-bad">{err}</p> : !items ? <div className="skeleton h-60" /> : !items.length ? <p className="py-14 text-center text-smoke">Nothing here yet. Upload a file to begin.</p> : <ul className="grid max-h-[60dvh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-4 lg:grid-cols-6">{items.map((m) => <li key={m.id}><button type="button" aria-pressed={sel.includes(m.url)} onClick={() => pick(m.url)} className={cx("block w-full overflow-hidden rounded-2xl bg-ivory text-left ring-offset-2 hover:ring-1", sel.includes(m.url) && "ring-2 ring-ink")}><span className="relative grid aspect-square place-items-center">{m.kind === "image" ? <Image src={m.url} alt="" fill sizes="160px" className="object-cover" /> : m.kind === "video" ? <video src={m.url} muted className="size-full object-cover" /> : "3D"}</span><span className="block truncate px-2 py-1.5 text-xs">{m.name}</span></button></li>)}</ul>}
      {multiple && <div className="mt-5 flex justify-end"><button type="button" className="btn btn-ink" disabled={!sel.length} onClick={() => { onPick(sel); onClose(); }}>Add {sel.length || ""}</button></div>}
    </div></Dialog>
  );
}
export function MediaInput({ value, onChange, kind, contain, dark }: { contain?: boolean; dark?: boolean; value: string | null; onChange: (v: string | null) => void; kind: "image" | "video" | "model" }) {
  const [open, setOpen] = useState(false);
  return <div className="flex flex-wrap items-center gap-3"><span className={`relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl text-smoke ${dark ? "bg-ink" : "bg-ivory"}`}>{value ? kind === "image" ? <Image src={value} alt="" fill sizes="80px" className={contain ? "object-contain p-2" : "object-cover"} /> : <span className="text-xs">{kind === "video" ? "Video" : "3D"}</span> : <ImagePlus size={20} />}</span><button type="button" className="btn btn-soft min-h-11" onClick={() => setOpen(true)}>{value ? "Change" : "Choose"}</button>{value && <button type="button" className="btn min-h-11 px-3" onClick={() => onChange(null)}>Remove</button>}<MediaPicker kind={kind} open={open} onClose={() => setOpen(false)} onPick={(u) => onChange(u[0]!)} /></div>;
}
export function TagsInput({ value, onChange, id, suggestions }: { value: string[]; onChange: (v: string[]) => void; id?: string; suggestions?: string[] }) {
  const [t, setT] = useState(""), add = () => { const x = t.trim(); if (x && !value.includes(x)) onChange([...value, x]); setT(""); };
  return <div><div className="flex gap-2"><input id={id} value={t} list={suggestions ? `${id}-l` : undefined} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} className="field" placeholder="Type and press Enter" />{suggestions && <datalist id={`${id}-l`}>{suggestions.map((s) => <option key={s}>{s}</option>)}</datalist>}<button type="button" className="btn btn-soft" onClick={add}>Add</button></div>{value.length > 0 && <ul className="mt-2.5 flex flex-wrap gap-2">{value.map((x, i) => <li key={x} className="flex items-center rounded-full bg-blush pl-4 text-sm">{x}{i > 0 && <button type="button" aria-label={`Move ${x} earlier`} className="ml-1 grid size-8 place-items-center" onClick={() => { const c = [...value]; [c[i - 1], c[i]] = [c[i]!, c[i - 1]!]; onChange(c); }}><ArrowUp size={13} /></button>}<button type="button" aria-label={`Remove ${x}`} className="grid size-9 place-items-center" onClick={() => onChange(value.filter((y) => y !== x))}><X size={13} /></button></li>)}</ul>}</div>;
}
export function PickList({ value, onChange, options, id }: { value: string[]; onChange: (v: string[]) => void; options: Option[]; id?: string }) {
  const move = (i: number, d: number) => { const c = [...value]; [c[i], c[i + d]] = [c[i + d]!, c[i]!]; onChange(c); };
  return <div><select id={id} value="" onChange={(e) => e.target.value && onChange([...value, e.target.value])} className="field"><option value="">Add</option>{options.filter((o) => !value.includes(o.id)).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>{value.length > 0 && <ol className="mt-2.5 space-y-1.5">{value.map((v, i) => <li key={v} className="flex items-center rounded-xl bg-ivory pl-4 text-sm"><span className="flex-1">{options.find((o) => o.id === v)?.name ?? "Removed item"}</span><button type="button" aria-label="Move up" disabled={!i} className="grid size-9 place-items-center disabled:opacity-25" onClick={() => move(i, -1)}><ArrowUp size={14} /></button><button type="button" aria-label="Move down" disabled={i === value.length - 1} className="grid size-9 place-items-center disabled:opacity-25" onClick={() => move(i, 1)}><ArrowDown size={14} /></button><button type="button" aria-label="Remove" className="grid size-9 place-items-center" onClick={() => onChange(value.filter((x) => x !== v))}><X size={14} /></button></li>)}</ol>}</div>;
}
export const Toggle = ({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) => <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40", on ? "bg-good" : "bg-stone/60")}><span className={cx("absolute left-1 top-1 size-5 rounded-full bg-white transition-transform", on && "translate-x-5")} /></button>;

/** Rows of two values: menu links, or questions and answers. */
export function PairsInput({ f, value, onChange, errors, id }: { f: Field; value: Record<string, string>[]; onChange: (v: Record<string, string>[]) => void; errors: Record<string, string>; id?: string }) {
  const q = f.pair!, move = (i: number, d: number) => { const c = [...value]; [c[i], c[i + d]] = [c[i + d]!, c[i]!]; onChange(c); }, set = (i: number, k: string, x: string) => onChange(value.map((r, n) => (n === i ? { ...r, [k]: x } : r)));
  const tool = "grid size-9 place-items-center rounded-full hover:bg-white disabled:opacity-25";
  return (
    <div id={id}>
      <ol className="space-y-2.5">{value.map((r, i) => { const e = errors[`${f.key}.${i}.${q.a}`] ?? errors[`${f.key}.${i}.${q.b}`]; return (
        <li key={i} className="rounded-2xl bg-ivory p-3">
          <div className={cx("grid gap-2", !q.long && "sm:grid-cols-2")}>
            <input aria-label={`${q.aLabel} ${i + 1}`} placeholder={q.aLabel} value={r[q.a] ?? ""} onChange={(x) => set(i, q.a, x.target.value)} className="field py-2.5!" />
            {q.long ? <textarea aria-label={`${q.bLabel} ${i + 1}`} placeholder={q.bLabel} rows={3} value={r[q.b] ?? ""} onChange={(x) => set(i, q.b, x.target.value)} className="field" /> : <input aria-label={`${q.bLabel} ${i + 1}`} placeholder={q.b === "href" ? "/shop or https://…" : q.bLabel} value={r[q.b] ?? ""} onChange={(x) => set(i, q.b, x.target.value)} className="field py-2.5!" />}
          </div>
          <div className="mt-1.5 flex items-center"><span className="flex-1 text-sm text-bad">{e}</span><button type="button" className={tool} aria-label={`Move ${q.one} ${i + 1} up`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={14} /></button><button type="button" className={tool} aria-label={`Move ${q.one} ${i + 1} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button><button type="button" className={tool} aria-label={`Remove ${q.one} ${i + 1}`} onClick={() => onChange(value.filter((_, n) => n !== i))}><X size={14} /></button></div>
        </li>); })}</ol>
      <button type="button" className="btn btn-soft mt-2.5 min-h-11" onClick={() => onChange([...value, { [q.a]: "", [q.b]: "" }])}>Add {q.one}</button>
    </div>
  );
}
const local = (v: unknown) => { if (!v) return ""; const d = new Date(String(v)); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
export type Values = Record<string, any>;
export const initial = (fields: Field[], row?: Values): Values => Object.fromEntries(fields.map((f) => [f.key, row?.[f.key] ?? f.default ?? (f.kind === "bool" ? false : ["tags", "products", "pairs"].includes(f.kind) ? [] : "")]));
/** Renders any field list from lib/resources, lib/sections or a settings page. */
export function Fields({ fields, v, set, errors, lookups = {}, isNew }: { fields: Field[]; v: Values; set: (v: Values) => void; errors: Record<string, string>; lookups?: Lookups; isNew?: boolean }) {
  const put = (k: string, x: unknown) => {
    const n = { ...v, [k]: x }, s = fields.find((f) => f.kind === "slug" && f.from === k);
    // The address follows the name only until the item exists, so live links never change by accident.
    if (s && isNew && (!v[s.key] || v[s.key] === slugify(String(v[k] ?? "")))) n[s.key] = slugify(String(x));
    set(n);
  };
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => {
        const wide = ["textarea", "rich", "tags", "products", "image", "video", "pairs"].includes(f.kind) || fields.length < 4, x = v[f.key];
        if (f.kind === "bool") return <div key={f.key} className="flex items-center justify-between gap-4 rounded-2xl bg-ivory px-4 py-3"><span><span className="block text-sm font-medium">{f.label}</span>{f.help && <span className="text-xs text-smoke">{f.help}</span>}</span><Toggle on={!!x} label={f.label} onChange={(b) => put(f.key, b)} /></div>;
        return (
          <Labelled key={f.key} label={f.label} required={f.required || ["tags", "products", "pairs"].includes(f.kind)} help={f.help} error={errors[f.key]} className={wide ? "sm:col-span-2" : ""}>
            {(a) => {
              const p = { ...a, className: "field", value: x ?? "", onChange: (e: { target: { value: string } }) => put(f.key, e.target.value) };
              switch (f.kind) {
                case "textarea": return <textarea {...p} rows={3} />;
                case "rich": return <textarea {...p} rows={14} />;
                case "number": return <input {...p} type="number" inputMode="numeric" min={f.min ?? 0} />;
                case "date": return <input {...p} type="datetime-local" value={local(x)} onChange={(e) => put(f.key, e.target.value ? new Date(e.target.value).toISOString() : null)} />;
                case "select": return <select {...p}>{!f.required && <option value="">Default</option>}{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
                case "relation": return <select {...p}><option value="">None</option>{(lookups[f.relation!] ?? []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>;
                case "tags": return <TagsInput id={a.id} value={x ?? []} onChange={(t) => put(f.key, t)} suggestions={lookups[f.key]?.map((o) => o.name)} />;
                case "products": return <PickList id={a.id} value={x ?? []} onChange={(t) => put(f.key, t)} options={lookups[f.relation ?? "products"] ?? []} />;
                case "pairs": return <PairsInput id={a.id} f={f} value={x ?? []} onChange={(t) => put(f.key, t)} errors={errors} />;
                case "image": case "video": return <MediaInput kind={f.kind} value={x || null} onChange={(u) => put(f.key, u)} />;
                case "color": return <input {...p} type="color" className="field h-12 p-1.5!" />;
                default: return <input {...p} type="text" />;
              }
            }}
          </Labelled>
        );
      })}
    </div>
  );
}
