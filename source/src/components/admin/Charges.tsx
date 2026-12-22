import { useState } from "react";
import Link from "next/link";
import { FormError, Spinner, TextField } from "../ui";
import { useAct } from "./client";
type Zone = { id: string; name: string; districts: string[]; charge: number; freeOver: number | null; eta: string; sort: number; active: boolean };
/** The charge for each area, changed right where payment is set up. */
export function Charges({ zones, sentence }: { zones: Zone[]; sentence: string }) {
  const [say, setSay] = useState(sentence);
  const [v, set] = useState(() => zones.map((z) => ({ ...z, charge: String(z.charge), freeOver: z.freeOver == null ? "" : String(z.freeOver) }))), a = useAct(), [bad, setBad] = useState("");
  const put = (id: string, p: object) => set((l) => l.map((z) => (z.id === id ? { ...z, ...p } : z))), num = (s: string) => /^\d{1,6}$/.test(s.trim());
  const save = async () => {
    setBad(""); if (v.some((z) => !num(z.charge) || (z.freeOver.trim() && !num(z.freeOver)))) return setBad("Write each amount as a whole number.");
    const changed = v.filter((z) => { const o = zones.find((x) => x.id === z.id)!; return String(o.charge) !== z.charge.trim() || String(o.freeOver ?? "") !== z.freeOver.trim() || o.eta !== z.eta; }), words = say.trim() && say !== sentence;
    for (const [i, z] of changed.entries()) if (!(await a.run("/api/admin/r/shipping", "PUT", { ...z, charge: Number(z.charge), freeOver: z.freeOver.trim() ? Number(z.freeOver) : "" }, i === changed.length - 1 && !words ? "Delivery settings saved" : ""))) return;
    if (words) await a.run("/api/admin/settings", "PUT", { key: "labels", value: { deliveryTime: say.trim() } }, "Delivery settings saved");
  };
  return <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}><ul className="space-y-5">{v.map((z) => <li key={z.id}><p className="mb-2 font-medium">{z.name}<span className="ml-2 text-sm font-normal text-smoke">{z.districts.length ? z.districts.join(", ") : "All other districts"}</span></p><div className="grid grid-cols-2 items-end gap-3 md:grid-cols-3"><TextField label={`${z.name} charge (৳)`} required inputMode="numeric" value={z.charge} onChange={(e) => put(z.id, { charge: e.target.value })} /><TextField label="Free over (৳)" inputMode="numeric" value={z.freeOver} onChange={(e) => put(z.id, { freeOver: e.target.value })} /><TextField label="Delivery time" value={z.eta} maxLength={60} placeholder="1–2 days" className="max-md:col-span-2" onChange={(e) => put(z.id, { eta: e.target.value })} /></div></li>)}</ul>
    <div className="mt-6 border-t border-line pt-5"><TextField label="Sentence at checkout" value={say} maxLength={160} help="{place} becomes the district, {eta} the delivery time" onChange={(e) => setSay(e.target.value)} /><p className="mt-2 text-sm text-smoke">Customers read: “{say.replaceAll("{place}", "Feni").replaceAll("{eta}", v.at(-1)?.eta || "3–5 days")}”</p></div>
    <div className="mt-5 space-y-3"><FormError>{bad || a.error}</FormError><div className="flex flex-wrap items-center gap-4"><button className="btn btn-ink" disabled={a.busy}>{a.busy && <Spinner />}Save delivery</button><Link href="/admin/shipping" className="link text-sm">Add an area or change districts</Link></div></div></form>;
}
