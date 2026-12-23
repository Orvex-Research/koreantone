"use client";
import { db } from "@/lib/db";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, BellRing, Ban, Send, Trash2 } from "lucide-react";
import { api, useUi } from "@/lib/client";
import { canPush, disablePush, enablePush, pushOn, showHere, tabAlerts } from "@/lib/push-client";
import { FormError, Labelled, Spinner, TextField } from "../ui";
import { ActionButton, useAct } from "./client";
import { MediaInput } from "./FieldForm";

export const BlockButton = ({ kind, value, reason = "", small }: { kind: "IP" | "PHONE" | "EMAIL"; value: string; reason?: string; small?: boolean }) => <ActionButton url="/api/admin/security" method="POST" body={{ kind, value, reason, days: 0 }} done={`${value} is blocked`} confirm={`Block ${value}? They won't be able to sign in or order.`} label={`Block ${value}`} className={small ? "grid size-10 place-items-center rounded-full text-smoke hover:bg-bad-soft hover:text-bad" : "btn btn-soft min-h-10 px-4 text-bad"}><Ban size={15} />{!small && `Block ${{ IP: "IP", PHONE: "phone", EMAIL: "email" }[kind]}`}</ActionButton>;
export function BlockForm() {
  const a = useAct(), [kind, setKind] = useState("IP");
  return (
    <form noValidate className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-[10rem_1fr_1fr_11rem_auto]" onSubmit={(e) => { e.preventDefault(); const el = e.currentTarget; void a.run("/api/admin/security", "POST", Object.fromEntries(new FormData(el)), "Blocked", () => el.reset()); }}>
      <Labelled label="Block by" required>{(p) => <select {...p} name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className="field"><option value="IP">IP address</option><option value="PHONE">Phone</option><option value="EMAIL">Email</option></select>}</Labelled>
      <TextField label={kind === "IP" ? "IP address" : kind === "PHONE" ? "Phone number" : "Email address"} name="value" required placeholder={kind === "IP" ? "103.4.145.2" : kind === "PHONE" ? "01XXXXXXXXX" : "name@example.com"} error={a.fields.value} /><TextField label="Reason" name="reason" />
      <Labelled label="For how long" required>{(p) => <select {...p} name="days" defaultValue="0" className="field"><option value="1">1 day</option><option value="7">7 days</option><option value="30">30 days</option><option value="0">Until I unblock</option></select>}</Labelled>
      <button className="btn btn-ink sm:mt-7" disabled={a.busy}>{a.busy && <Spinner />}Block</button>
    </form>
  );
}
/** Edit, message and delete tools for one customer. */
export function CustomerForm({ u }: { u: { id: string; name: string; email: string; phone: string; staffNote: string } }) {
  const url = `/api/admin/customers/${u.id}`, a = useAct(), b = useAct(), data = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <form noValidate className="space-y-4" onSubmit={(e) => void a.run(url, "PATCH", data(e), "Customer saved")}><TextField label="Name" name="name" required defaultValue={u.name} error={a.fields.name} /><TextField label="Email" name="email" type="email" required defaultValue={u.email} error={a.fields.email} /><TextField label="Phone" name="phone" defaultValue={u.phone} error={a.fields.phone} /><button className="btn btn-ink" disabled={a.busy}>Save customer</button></form>
      <form noValidate className="flex flex-col gap-4" onSubmit={(e) => void b.run(url, "PATCH", data(e), "Note saved")}><Labelled label="Private note" help="Only staff can see this" className="flex-1">{(p) => <textarea {...p} name="staffNote" rows={7} maxLength={2000} defaultValue={u.staffNote} className="field" />}</Labelled><button className="btn btn-soft self-start" disabled={b.busy}>Save note</button></form>
    </div>
  );
}
export function RemoveButton({ url, body, name, back, children }: { url: string; body?: unknown; name: string; back: string; children: React.ReactNode }) {
  const r = useRouter(), a = useAct();
  return <button type="button" className="btn btn-soft min-h-11 text-bad" disabled={a.busy} onClick={() => { if (confirm(`Delete ${name}? This can't be undone.`)) void a.run(url, "DELETE", body, "Deleted").then((ok) => { if (ok) r.push(back); }); }}>{a.busy ? <Spinner size={16} /> : <Trash2 size={16} />}{children}</button>;
}
export function DemoButton({ left }: { left: number }) {
  const a = useAct();
  return <button type="button" className="btn btn-soft text-bad" disabled={a.busy || !left} onClick={() => { if (confirm("Delete all demo products, sample reviews and demo orders? Things you added yourself stay.")) void a.run("/api/admin/demo", "DELETE", undefined, "Demo content deleted"); }}>{a.busy ? <Spinner size={16} /> : <Trash2 size={16} />}{left ? "Delete demo content" : "No demo content left"}</button>;
}
/** Tick orders in the list, then delete them together. Works on the plain table rows next to it. */
export function BulkDelete() {
  const [ids, setIds] = useState<string[]>([]), a = useAct(), say = useUi((s) => s.say);
  useEffect(() => {
    const read = () => setIds([...document.querySelectorAll<HTMLInputElement>("input[data-pick]:checked")].map((x) => x.value));
    const f = (e: Event) => { const t = e.target as HTMLInputElement; if (t.matches?.("[data-pick-all]")) document.querySelectorAll<HTMLInputElement>("input[data-pick]").forEach((x) => { x.checked = t.checked; }); if (t.matches?.("[data-pick],[data-pick-all]")) read(); };
    document.addEventListener("change", f);
    return () => document.removeEventListener("change", f);
  }, []);
  if (!ids.length) return null;
  return <div className="page-in fixed inset-x-4 bottom-5 z-40 mx-auto flex w-fit items-center gap-3 rounded-full bg-ink py-2 pl-6 pr-2 text-sm text-white shadow-soft"><span>{ids.length} selected</span><button type="button" className="btn min-h-10 bg-white text-bad" disabled={a.busy} onClick={() => { if (confirm(`Delete ${ids.length} ${ids.length === 1 ? "order" : "orders"} for good?`)) void a.run("/api/admin/orders", "DELETE", { ids }, "", (r) => { document.querySelectorAll<HTMLInputElement>("input[data-pick],input[data-pick-all]").forEach((x) => { x.checked = false; }); setIds([]); say(`${r.deleted} deleted${r.kept.length ? `. ${r.kept[0]}` : ""}`, r.kept.length > 0); }); }}>{a.busy ? <Spinner size={16} /> : <Trash2 size={15} />}Delete</button></div>;
}

export function DeviceAlerts() {
  const [on, set] = useState<"off" | "tab" | "full" | null>(null), [busy, setBusy] = useState(false), say = useUi((s) => s.say), a = useAct();
  useEffect(() => { void pushOn().then(async (full) => { if (full) return set("full"); if (!tabAlerts()) return set("off"); set("tab"); const now = await enablePush({ staff: true }).catch(() => "tab" as const); set(now === "full" ? "full" : "tab"); }); }, []);
  if (on === null) return <div className="skeleton h-12 w-60" />;
  if (!canPush()) return <p className="text-sm text-smoke">{location.protocol === "http:" ? <>This address has no https yet, and browsers only allow alerts with it. Open the site with https:// at the start.</> : <>This browser can&rsquo;t receive alerts. Alerts work once the site is online with https, not for a file opened from a folder. On an iPhone, add the site to the Home Screen first and open it from there.</>}</p>;
  const flip = async () => { setBusy(true); try { if (on !== "off") { await disablePush(); set("off"); say("Alerts are off on this device"); } else { const r = await enablePush({ staff: true }); set(r === "tab" ? "tab" : "full"); say("Alerts are on for this device"); } } catch (e) { say((e as Error).message, true); } setBusy(false); };
  const test = () => void (on === "tab" ? showHere("Test alert", "Alerts work on this device.", "/admin", "test").then(() => say("Test sent"), (e) => say((e as Error).message, true)) : a.run("/api/admin/push", "POST", { title: "Test alert", body: "Alerts work on this device.", href: "/admin", test: true }, "Test sent"));
  return <><div className="flex flex-wrap gap-2"><button type="button" className={on !== "off" ? "btn btn-soft" : "btn btn-ink"} disabled={busy} onClick={() => void flip()}>{busy ? <Spinner size={16} /> : on !== "off" ? <BellRing size={16} /> : <Bell size={16} />}{on !== "off" ? "Turn off on this device" : "Turn on for this device"}</button>{on !== "off" && <button type="button" className="btn btn-soft" disabled={a.busy} onClick={test}>Send a test</button>}</div>{on === "tab" && <p role="status" className="mt-4 rounded-2xl bg-ivory p-4 text-sm">Alerts come while an admin tab is open, also in the background. For alerts with the admin closed, install the server function once: step 5 of the guide.</p>}</>;
}
export function CampaignForm() {
  const a = useAct(), [image, setImage] = useState<string | null>(null), say = useUi((s) => s.say);
  return (
    <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); const el = e.currentTarget; if (!confirm("Send this offer to every customer now?")) return; void a.run("/api/admin/push", "POST", { ...Object.fromEntries(new FormData(el)), image }, "", (r) => { el.reset(); setImage(null); say(`Offer is live in the shop${r.sent ? `, and on ${r.sent} ${r.sent === 1 ? "phone or computer" : "phones and computers"}` : ""}`); }); }}>
      <TextField label="Title" name="title" required maxLength={80} placeholder="Eid offer: 15% off serums" error={a.fields.title} /><Labelled label="Message" required error={a.fields.body}>{(p) => <textarea {...p} name="body" rows={3} maxLength={200} className="field" />}</Labelled>
      <TextField label="Opens" name="href" defaultValue="/shop" help="The page a tap leads to, such as /shop or /category/serum" error={a.fields.href} /><div><p className="mb-1.5 text-sm font-medium">Picture <span className="font-normal text-smoke">(optional)</span></p><MediaInput kind="image" value={image} onChange={setImage} /></div>
      <FormError>{a.error}</FormError><button className="btn btn-ink" disabled={a.busy}>{a.busy ? <Spinner /> : <Send size={16} />}Send offer</button>
    </form>
  );
}
type Word = { en: string; bn: string; ko: string };
/** Every built-in sentence with its translations. Only rows that differ from the built-in text are saved. */
export function Words({ base, mine }: { base: Word[]; mine: Word[] }) {
  const [rows, setRows] = useState<Word[]>(() => { const m = new Map(mine.map((w) => [w.en, w])); return [...mine.filter((w) => !base.some((b) => b.en === w.en)), ...base.map((b) => { const o = m.get(b.en); return o ? { en: b.en, bn: o.bn || b.bn, ko: o.ko || b.ko } : b; })]; }), [q, setQ] = useState(""), [n, setN] = useState(20), a = useAct(), known = useRef(new Map(base.map((b) => [b.en, b])));
  const put = (en: string, p: Partial<Word>) => setRows((r) => r.map((x) => (x.en === en ? { ...x, ...p } : x))), w = q.trim().toLowerCase(), hits = rows.filter((r) => !w || [r.en, r.bn, r.ko].some((x) => x.toLowerCase().includes(w)));
  const add = () => { const en = q.trim(); if (en && !rows.some((r) => r.en === en)) setRows([{ en, bn: "", ko: "" }, ...rows]); };
  const save = () => a.run("/api/admin/settings", "PUT", { key: "i18n", value: { words: rows.filter((r) => { const b = known.current.get(r.en); return (r.bn || r.ko) && (!b || b.bn !== r.bn || b.ko !== r.ko); }) } }, "Translations saved");
  return (
    <div>
      <div className="flex flex-wrap gap-2"><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(20); }} aria-label="Search the words" placeholder="Search in any language" className="field sm:max-w-sm" />{w && !hits.some((h) => h.en === q.trim()) && <button type="button" className="btn btn-soft" onClick={add}>Add this English text</button>}</div>
      <p className="mt-2 text-sm text-smoke">To translate your own text, such as a product description, paste the exact English text above and add it.</p>
      <ul className="mt-5 divide-y divide-line">{hits.slice(0, n).map((r) => <li key={r.en} className="grid gap-2.5 py-3.5 md:grid-cols-3"><p className="whitespace-pre-line self-center text-sm">{r.en}</p>{(["bn", "ko"] as const).map((l) => <textarea key={l} lang={l} rows={Math.min(4, 1 + Math.floor(r[l].length / 45))} aria-label={`${l === "bn" ? "Bangla" : "Korean"} for ${r.en.slice(0, 60)}`} placeholder={l === "bn" ? "বাংলা" : "한국어"} value={r[l]} onChange={(e) => put(r.en, { [l]: e.target.value })} className="field py-2!" />)}</li>)}</ul>
      {hits.length > n && <button type="button" className="btn btn-soft mt-4" onClick={() => setN(n + 40)}>Show more of {hits.length}</button>}
      <div className="mt-6 space-y-4"><FormError>{a.error}</FormError><button type="button" className="btn btn-ink" disabled={a.busy} onClick={() => void save()}>{a.busy && <Spinner />}Save translations</button></div>
    </div>
  );
}

const NOTES = [880, 1108.7, 1318.5, 1108.7];
export const chime = (c: AudioContext, out: AudioNode) => NOTES.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.16; o.frequency.value = f; o.type = "triangle"; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(out); o.start(t); o.stop(t + 0.55); });
export function TestRing() { const say = useUi((s) => s.say); return <button type="button" className="btn btn-soft min-h-11" onClick={() => { try { const c = new AudioContext(); void c.resume(); chime(c, c.destination); setTimeout(() => void c.close(), 2500); } catch { say("This browser can’t play the sound.", true); } }}><BellRing size={16} />Hear the ring</button>; }
/** Watches for orders while any admin page is open, and rings until someone looks. */
export function OrderBell({ ring, seconds, onCounts }: { ring: boolean; seconds: number; onCounts: (unread: number, pending: number) => void }) {
  const last = useRef<string | null>(null), newest = useRef(""), [hit, setHit] = useState<{ title: string; body: string; href: string } | null>(null), stop = useRef<() => void>(() => {}), r = useRouter(), ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    // Browsers allow sound only after a first tap on the page.
    const wake = () => { try { ctx.current ??= new AudioContext(); void ctx.current.resume(); } catch { /* no sound here */ } };
    addEventListener("pointerdown", wake); addEventListener("keydown", wake);
    let live = true;
    const bell = () => {
      const c = ctx.current; if (!c || c.state !== "running") return () => {};
      const out = c.createGain(); out.gain.value = 0.5; out.connect(c.destination);
      const ring = () => chime(c, out);
      ring(); const every = setInterval(ring, 1500), end = setTimeout(() => clearInterval(every), seconds * 1000);
      return () => { clearInterval(every); clearTimeout(end); out.disconnect(); };
    };
    const look = async () => {
      const d = await api<{ unread: number; pending: number; last: { id: string; title: string; body: string; href: string | null; at?: string } | null }>("/api/admin/live").catch(() => null);
      if (!live || !d) return;
      onCounts(d.unread, d.pending);
      const id = d.last?.id ?? "";
      if (last.current !== null && id && id !== last.current && (!d.last?.at || d.last.at > newest.current)) { stop.current(); if (ring) { stop.current = bell(); navigator.vibrate?.([300, 120, 300]); } 
        // Two orders can come between two looks. Each of them is announced.
        const since = newest.current, all = since ? await db.notification!.findMany({ where: { type: "ORDER", createdAt: { gt: since } }, orderBy: { createdAt: "asc" }, take: 10 }).catch(() => []) as { id: string; title: string; body: string; href: string | null }[] : [], news = all.length ? all : [{ ...d.last!, id }], one = news[news.length - 1]!, many = news.length > 1;
        if (document.hidden && tabAlerts()) for (const n of news) void showHere(n.title, n.body, n.href ?? "/admin/orders", n.id).catch(() => {});
        setHit(many ? { title: `${news.length} new orders`, body: news.map((n) => n.title.replace(/^New order /, "")).join(", "), href: "/admin/orders" } : { title: one.title, body: one.body, href: one.href ?? "/admin/orders" }); document.title = `(${news.length}) ${many ? "New orders" : one.title}`; r.refresh(); }
      last.current = id; if (d.last?.at && d.last.at > newest.current) newest.current = d.last.at;
    };
    void look(); const t = setInterval(look, 8_000), back = () => { if (!document.hidden) void look(); };
    document.addEventListener("visibilitychange", back);
    // After clearing the list an older order comes first. That is no news.
    const fresh = () => { last.current = null; void look(); }; window.addEventListener("kt:cleared", fresh);
    return () => { window.removeEventListener("kt:cleared", fresh); live = false; stop.current(); clearInterval(t); document.removeEventListener("visibilitychange", back); removeEventListener("pointerdown", wake); removeEventListener("keydown", wake); };
  }, [ring, seconds]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { stop.current(); setHit(null); };
  if (!hit) return null;
  return <div role="alert" className="page-in fixed inset-x-4 top-4 z-[80] mx-auto flex max-w-lg items-center gap-4 rounded-[24px] border border-gold bg-white p-4 shadow-soft"><span className="gilt grid size-12 shrink-0 place-items-center rounded-full text-ink motion-safe:animate-bounce"><BellRing size={20} /></span><span className="min-w-0 flex-1"><strong className="block truncate font-semibold">{hit.title}</strong><span className="block truncate text-sm text-smoke">{hit.body}</span></span><button type="button" className="btn btn-ink min-h-11 px-4" onClick={() => { close(); r.push(hit.href); }}>Open</button><button type="button" className="btn min-h-11 px-2" onClick={close}>Dismiss</button></div>;
}
