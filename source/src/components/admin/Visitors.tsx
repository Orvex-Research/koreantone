import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Copy, Download } from "lucide-react";
import { useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import { BASE, ONLINE } from "@/lib/mail";
import { rpc } from "@/lib/sb";
import { Card } from "./kit";
type Now = { now: number; pages: { path: string; title: string; n: number }[] };
/** Asks again every five seconds while the page is open. */
export function Live({ first }: { first: Now }) {
  const [d, set] = useState(first);
  useEffect(() => { let on = true; const look = () => { if (!document.hidden) void rpc<Now>("kt_online").then((x) => { if (on) set(x); }).catch(() => {}); }, t = setInterval(look, 5000); return () => { on = false; clearInterval(t); }; }, []);
  return (
    <Card className="lacquer border-0! text-white"><div className="grid gap-8 md:grid-cols-[15rem_1fr]">
      <div><p className="flex items-center gap-2.5 text-sm text-white/75"><span className={cx("size-2.5 rounded-full", d.now ? "pulse bg-[#6fd19a]" : "bg-white/30")} />Online now</p><p aria-live="polite" className="mt-2 font-serif text-7xl font-light leading-none tracking-tight text-gold-soft"><span key={d.now} className="pop inline-block">{d.now}</span></p><p className="mt-3 text-sm text-white/65">Updates by itself every 5 seconds</p></div>
      <div><p className="mb-3 text-sm text-white/75">Which page they are on</p>{d.pages.length ? <ul className="space-y-2.5">{d.pages.slice(0, 12).map((p) => <li key={p.path} className="relative overflow-hidden rounded-xl bg-white/8 px-4 py-2.5"><span aria-hidden className="absolute inset-y-0 left-0 bg-white/12 transition-[width] duration-700" style={{ width: `${(p.n / Math.max(1, d.now)) * 100}%` }} /><span className="relative flex items-center justify-between gap-4"><span className="min-w-0 truncate">{p.path === "/" ? "Homepage" : p.title || p.path}<span className="ml-2 text-sm text-white/55">{p.path}</span></span><strong className="tabular-nums">{p.n}</strong></span></li>)}</ul> : <p className="text-white/60">Nobody is on the site at this moment.</p>}</div>
    </div></Card>
  );
}
/** The code itself, drawn here so it needs no outside service. */
function Code({ link }: { link: string }) {
  const say = useUi((s) => s.say), q = useMemo(() => { const c = qrcode(0, "M"); c.addData(link); c.make(); return c; }, [link]), n = q.getModuleCount();
  const cells = useMemo(() => { let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return d; }, [q, n]);
  const save = () => { const k = 24, m = 4, c = document.createElement("canvas"); c.width = c.height = (n + m * 2) * k; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000"; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + m) * k, (y + m) * k, k, k); const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `qr-${new URL(link).hostname}.png`; a.click(); };
  return <div className="flex flex-wrap items-center gap-6"><svg viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={`QR code for ${link}`} className="size-40 shrink-0 rounded-2xl border border-line" style={{ background: "#fff" }}><path d={cells} fill="#000" shapeRendering="crispEdges" /></svg><div className="min-w-0"><p className="break-all font-semibold">{link}</p><p className="mt-1.5 max-w-xs text-sm text-smoke">Whoever opens it is counted and lands on the homepage. Print the code on parcels, cards or posters.</p><div className="mt-4 flex flex-wrap gap-2"><button type="button" className="btn btn-ink min-h-11" onClick={save}><Download size={16} />Download QR code</button><button type="button" className="btn btn-soft min-h-11" onClick={() => void navigator.clipboard.writeText(link).then(() => say("Link copied"), () => say("Copying isn’t allowed here. Select the link and copy it.", true))}><Copy size={16} />Copy link</button></div></div></div>;
}
/** Accepts whatever someone types or pastes: example.com, https://www.example.com/ or example.com/qr. */
export const qrLink = (typed: string) => { const t = typed.trim().replace(/\/+$/, "").replace(/\/qr$/i, ""); if (!t) return null; try { const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); return /^([a-z0-9-]+\.)+[a-z0-9-]{2,}$|^(\d+\.){3}\d+$|^localhost$/i.test(u.hostname) ? `${u.origin}${u.pathname.replace(/\/+$/, "")}/qr` : null; } catch { return null; } };
/** Online the shop knows its own address. Opened from a folder it has none, so the domain is asked for and remembered. */
export function QrCode() {
  const [typed, set] = useState(() => { if (ONLINE) return BASE.replace(/^https:\/\//, "").replace(/\/+$/, ""); try { return localStorage.getItem("kt-qr-domain") ?? ""; } catch { return ""; } }), link = qrLink(typed);
  const change = (v: string) => { set(v); if (!ONLINE) try { localStorage.setItem("kt-qr-domain", v); } catch { /* private mode */ } };
  return <><label className="mb-6 block"><span className="mb-1.5 block text-sm font-medium">Your domain</span><input className="field" value={typed} onChange={(e) => change(e.target.value)} placeholder="example.com" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="qr-help" /><span id="qr-help" className="mt-1.5 block text-sm text-smoke">{ONLINE ? "Taken from the address this site runs on. The link and code change with it." : "Type the domain your site will run on. The link and code are made from it."}</span></label>
    {link ? <Code link={link} /> : <p role="status" className="rounded-2xl bg-ivory p-5 text-smoke">{typed.trim() ? "That isn’t a complete domain yet. Example: example.com" : "Your QR code appears here once you type a domain."}</p>}</>;
}
