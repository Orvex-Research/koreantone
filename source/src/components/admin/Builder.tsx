"use client";
import { useEffect, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { ArrowDown, ArrowUp, GripVertical, Plus } from "lucide-react";
import { SECTION_TYPES } from "@/lib/sections";
import { CloseButton, Dialog, FormError, Spinner, TextField } from "../ui";
import { DeleteButton, useAct } from "./client";
import { Fields, initial, Toggle, type Option, type Values } from "./FieldForm";
type S = { id: string; type: string; label: string; enabled: boolean; content: Values };
export function Builder({ sections, products, models }: { sections: S[]; products: Option[]; models: Option[] }) {
  const [list, setList] = useState(sections), [edit, setEdit] = useState<Partial<S> & { type: string } | null>(null), [adding, setAdding] = useState(false), a = useAct(), o = useAct();
  useEffect(() => setList(sections), [sections]);
  const save = (l: S[]) => { if (l.map((x) => x.id).join() !== sections.map((x) => x.id).join()) void o.run("/api/admin/homepage", "PATCH", { order: l.map((x) => x.id) }, "Order saved").then((ok) => { if (!ok) setList(sections); }); };
  const move = (i: number, d: number) => { const c = [...list]; [c[i], c[i + d]] = [c[i + d]!, c[i]!]; setList(c); save(c); };
  const open = (s: Partial<S> & { type: string }) => { a.clear(); setEdit({ ...s, content: initial(SECTION_TYPES[s.type]!.fields, s.content) }); };
  const def = edit && SECTION_TYPES[edit.type];
  return (
    <>
      {!list.length && <div className="rounded-[24px] border border-gold bg-white p-7 text-center md:p-12"><p className="font-serif text-3xl font-light tracking-tight">Your homepage is empty</p><p className="mx-auto mt-3 max-w-lg text-smoke">Start with the full ready-made homepage: the 3D opening, picture slider, video, product gallery, banners and more. Then change every photo, text and button here, or remove what you don&rsquo;t want.</p><button type="button" className="btn btn-ink mt-6" disabled={o.busy} onClick={() => void o.run("/api/admin/homepage/starter", "POST", {}, "Your homepage is ready")}>{o.busy && <Spinner />}Add the ready-made homepage</button></div>}
      <Reorder.Group axis="y" values={list} onReorder={setList} className="space-y-2.5">{list.map((s, i) => <Row key={s.id} s={s} onDrop={() => save(list)}>
        <button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => open(s)}><span className="block truncate font-medium">{s.label}</span><span className="block truncate text-sm text-smoke">{SECTION_TYPES[s.type]?.label}: {SECTION_TYPES[s.type]?.about}</span></button>
        <span className="hidden sm:flex"><button type="button" aria-label={`Move ${s.label} up`} disabled={!i || o.busy} onClick={() => move(i, -1)} className="grid size-10 place-items-center disabled:opacity-25"><ArrowUp size={16} /></button><button type="button" aria-label={`Move ${s.label} down`} disabled={i === list.length - 1 || o.busy} onClick={() => move(i, 1)} className="grid size-10 place-items-center disabled:opacity-25"><ArrowDown size={16} /></button></span>
        <button type="button" className="btn btn-soft min-h-10 px-4" onClick={() => open(s)}>Edit</button><Toggle on={s.enabled} label={`Show ${s.label}`} disabled={o.busy} onChange={(enabled) => void o.run("/api/admin/homepage", "PATCH", { id: s.id, enabled }, enabled ? "Section shown" : "Section hidden")} /><DeleteButton url="/api/admin/homepage" id={s.id} name={s.label} /></Row>)}</Reorder.Group>
      <button type="button" className="btn btn-ink mt-5" onClick={() => setAdding(true)}><Plus size={16} />Add section</button>
      <Dialog open={adding} onClose={() => setAdding(false)} title="Add section"><div className="p-5 md:p-8"><div className="mb-5 flex justify-between"><h2 className="text-2xl tracking-tight">Add section</h2><CloseButton onClick={() => setAdding(false)} /></div><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(SECTION_TYPES).map(([k, t]) => <li key={k}><button type="button" className="h-full w-full rounded-2xl bg-ivory p-5 text-left transition hover:bg-blush" onClick={() => { setAdding(false); open({ type: k, label: t.label }); }}><span className="block font-serif text-lg">{t.label}</span><span className="mt-1 block text-sm text-smoke">{t.about}</span></button></li>)}</ul></div></Dialog>
      <Dialog open={!!edit} onClose={() => setEdit(null)} title="Edit section" side="right" className="w-[min(40rem,100vw)]!">{edit && def && <form noValidate className="space-y-6 p-5 md:p-8" onSubmit={(e) => { e.preventDefault(); void a.run("/api/admin/homepage", edit.id ? "PUT" : "POST", { id: edit.id, type: edit.type, label: edit.label, content: edit.content }, "Section saved", () => setEdit(null)); }}><div className="flex items-center justify-between"><h2 className="text-2xl tracking-tight">{def.label}</h2><CloseButton onClick={() => setEdit(null)} /></div><TextField label="Name in this list" required value={edit.label ?? ""} error={a.fields.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} />{def.fields.length ? <Fields fields={def.fields} v={edit.content!} set={(content) => setEdit({ ...edit, content })} errors={a.fields} lookups={{ products, models }} /> : <p className="text-smoke">This section has no settings of its own. {def.about}.</p>}<FormError>{a.error}</FormError><button className="btn btn-ink" disabled={a.busy}>{a.busy && <Spinner />}Save section</button></form>}</Dialog>
    </>
  );
}
function Row({ s, children, onDrop }: { s: S; children: React.ReactNode; onDrop: () => void }) {
  const c = useDragControls();
  return <Reorder.Item value={s} dragListener={false} dragControls={c} onDragEnd={onDrop} className={`flex items-center gap-2.5 rounded-2xl border border-line bg-white p-2.5 pr-3 ${s.enabled ? "" : "opacity-60"}`}><span aria-hidden onPointerDown={(e) => c.start(e)} className="grid size-10 cursor-grab touch-none place-items-center text-smoke active:cursor-grabbing"><GripVertical size={18} /></span>{children}</Reorder.Item>;
}
