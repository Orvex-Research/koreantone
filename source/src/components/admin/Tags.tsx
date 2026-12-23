"use client";
import { useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { googleId, pixelId } from "@/lib/tags";
import { useAct } from "./client";
import { FormError, Spinner } from "../ui";

const KIND = { google: { key: "googleTag", read: googleId, label: "Google tag", ph: "GTM-XXXXXXX or G-XXXXXXXXXX", off: "Google tag switched off" }, pixel: { key: "metaPixelId", read: pixelId, label: "Pixel ID", ph: "15 or 16 digits", off: "Facebook Pixel switched off" } };
/** One box that takes the bare ID or the whole code. */
export function TagForm({ kind, value }: { kind: "google" | "pixel"; value: string }) {
  const k = KIND[kind], [v, setV] = useState(value), [bad, setBad] = useState(false), a = useAct();
  const save = async (id: string) => { setBad(false); setV(id); await a.run("/api/admin/settings", "PUT", { key: "tracking", value: { [k.key]: id } }, id ? `${id} saved` : k.off); };
  return <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); const id = v.trim() ? k.read(v) : ""; if (id === null) return setBad(true); void save(id); }}>
    <label className="block"><span className="label">{k.label}</span><textarea aria-label={k.label} rows={v.length > 60 ? 5 : 1} spellCheck={false} autoComplete="off" className="field font-mono" value={v} placeholder={k.ph} aria-invalid={bad} onChange={(e) => { setV(e.target.value); setBad(false); }} onPaste={(e) => { const id = k.read(e.clipboardData.getData("text")); if (id) { e.preventDefault(); setV(id); setBad(false); } }} /></label>
    {bad && <p role="alert" className="text-sm text-bad">No ID found in this text. Copy the code again, or type only the ID.</p>}<FormError>{a.error}</FormError>
    <div className="flex flex-wrap gap-2.5"><button className="btn btn-ink min-h-11" disabled={a.busy}>{a.busy ? <Spinner size={16} /> : "Save"}</button>{value && <button type="button" className="btn btn-soft min-h-11" disabled={a.busy} onClick={() => void save("")}>Switch off</button>}</div>
  </form>;
}

type Line = { ok: boolean; text: string };
/** Opens a page of the shop out of sight and looks whether the visit really leaves for Google and Facebook. */
export function TagCheck({ google, pixel }: { google: string; pixel: string }) {
  const [busy, setBusy] = useState(false), [out, setOut] = useState<Line[] | null>(null);
  const run = async () => {
    setBusy(true); setOut(null);
    const f = document.createElement("iframe"); f.title = "Test visit"; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.style.cssText = "position:fixed;left:-3000px;top:0;width:1200px;height:800px;border:0"; f.src = `about.html?tagcheck=${Date.now()}`; document.body.append(f);
    const seen = (re: RegExp) => { try { return f.contentWindow!.performance.getEntriesByType("resource").some((r) => re.test(r.name)); } catch { return false; } };
    let g = !google, p = !pixel; for (let i = 0; i < 40 && !(g && p); i++) { await new Promise((r) => setTimeout(r, 500)); g ||= seen(/\/g\/collect/); p ||= seen(/facebook\.com\/tr/); }
    const block = "An ad blocker in this browser can also cause this: switch it off, or try another browser.", lines: Line[] = [];
    if (google) lines.push(g ? { ok: true, text: `${google}: a test visit was sent to Google.` } : { ok: false, text: `${google}: nothing was sent to Google. Check the ID. ${block}` });
    if (pixel) lines.push(p ? { ok: true, text: `${pixel}: a test visit was sent to Facebook.` } : { ok: false, text: `${pixel}: nothing was sent to Facebook. Check the ID. ${block}` });
    f.remove(); setOut(lines); setBusy(false);
  };
  if (!google && !pixel) return <p className="text-smoke">Save an ID first, then test it here.</p>;
  return <div className="space-y-4"><button type="button" className="btn btn-ink" disabled={busy} onClick={() => void run()}>{busy ? <><Spinner size={16} />Testing, up to 20 seconds</> : "Test now"}</button><ul role="status" className="space-y-3">{out?.map((l) => <li key={l.text} className="flex gap-3">{l.ok ? <CircleCheck size={19} className="mt-0.5 shrink-0 text-good" /> : <CircleAlert size={19} className="mt-0.5 shrink-0 text-bad" />}<span>{l.text}</span></li>)}</ul></div>;
}
