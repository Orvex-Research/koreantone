"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { Field } from "@/lib/fields";
import { api, ApiError, useUi } from "@/lib/client";
import { CloseButton, Dialog, FormError, Spinner } from "../ui";
import { Fields, initial, Toggle, type Lookups, type Values } from "./FieldForm";

/** One place for "call the API, say what happened, refresh the page data". */
export function useAct() {
  const r = useRouter(), say = useUi((s) => s.say), [busy, setBusy] = useState(false), [error, setError] = useState(""), [fields, setFields] = useState<Record<string, string>>({});
  const run = async (url: string, method: string, body: unknown, done: string, after?: (r: any) => void) => {
    setBusy(true); setError(""); setFields({});
    try { const x = await api(url, method, body); if (done) say(done); after?.(x); r.refresh(); return true; }
    catch (e) { setError((e as Error).message); if (e instanceof ApiError) setFields(e.fields ?? {}); say((e as Error).message, true); return false; }
    finally { setBusy(false); }
  };
  return { run, busy, error, fields, clear: () => { setError(""); setFields({}); } };
}
export function ActionButton({ url, method = "PATCH", body, done, confirm: q, children, className = "btn btn-soft min-h-11", label }: { url: string; method?: string; body?: unknown; done: string; confirm?: string; children: React.ReactNode; className?: string; label?: string }) {
  const a = useAct();
  return <button type="button" className={className} aria-label={label} title={label} disabled={a.busy} onClick={() => { if (!q || confirm(q)) void a.run(url, method, body, done); }}>{a.busy ? <Spinner size={16} /> : children}</button>;
}
export function ToggleCell({ url, method = "PATCH", body, on, label }: { url: string; method?: string; body: (v: boolean) => unknown; on: boolean; label: string }) {
  const a = useAct();
  return <Toggle on={on} label={label} disabled={a.busy} onChange={(v) => void a.run(url, method, body(v), "Saved")} />;
}
/** Create and edit dialog for the simple resources. */
export function ResourceEditor({ resource, one, fields, row, lookups }: { resource: string; one: string; fields: Field[]; row?: Values; lookups: Lookups }) {
  const [open, setOpen] = useState(false), [v, setV] = useState<Values>({}), a = useAct();
  return (
    <>
      {row ? <button aria-label="Edit" title="Edit" className="grid size-10 place-items-center rounded-full hover:bg-blush" onClick={() => { a.clear(); setV(initial(fields, row)); setOpen(true); }}><Pencil size={16} /></button> : <button className="btn btn-ink min-h-11" onClick={() => { a.clear(); setV(initial(fields)); setOpen(true); }}><Plus size={16} />Add {one}</button>}
      <Dialog open={open} onClose={() => setOpen(false)} title={row ? `Edit ${one}` : `Add ${one}`} className="max-w-3xl!">
        <form noValidate className="p-5 text-left md:p-8" onSubmit={(e) => { e.preventDefault(); void a.run(`/api/admin/r/${resource}`, row ? "PUT" : "POST", row ? { ...v, id: row.id } : v, "Saved", () => setOpen(false)); }}>
          <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl tracking-tight">{row ? `Edit ${one}` : `Add ${one}`}</h2><CloseButton onClick={() => setOpen(false)} /></div>
          <Fields fields={fields} v={v} set={setV} errors={a.fields} lookups={lookups} isNew={!row} />
          <div className="mt-7 space-y-4"><FormError>{a.error}</FormError><button className="btn btn-ink" disabled={a.busy}>{a.busy && <Spinner />}Save {one}</button></div>
        </form>
      </Dialog>
    </>
  );
}
export const DeleteButton = ({ url, id, name, body }: { url: string; id: string; name: string; body?: unknown }) => <ActionButton url={url} method="DELETE" body={body ?? { id }} done="Deleted" confirm={`Delete “${name}”? This can't be undone.`} className="grid size-10 place-items-center rounded-full text-smoke hover:bg-bad-soft hover:text-bad" label="Delete"><Trash2 size={16} /></ActionButton>;

export function SettingsForm({ group, fields, value, lookups }: { group: string; fields: Field[]; value: Values; lookups?: Lookups }) {
  const [v, setV] = useState<Values>(value), a = useAct();
  return <form noValidate onSubmit={(e) => { e.preventDefault(); const n = Object.fromEntries(fields.map((f) => [f.key, f.kind === "number" ? Number(v[f.key]) : v[f.key] ?? ""])); void a.run("/api/admin/settings", "PUT", { key: group, value: n }, "Settings saved"); }}><Fields fields={fields} v={v} set={setV} errors={a.fields} lookups={lookups} /><div className="mt-6 space-y-4"><FormError>{a.error}</FormError><button className="btn btn-ink" disabled={a.busy}>{a.busy && <Spinner />}Save</button></div></form>;
}
