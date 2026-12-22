"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { LocateFixed, MapPin, X } from "lucide-react";
import { api } from "@/lib/client";
import { T, useT } from "../I18n";
import { Spinner } from "../ui";
export type Spot = { lat: number; lng: number; accuracy: number };
type Found = { address: string; city: string; district: string; exact: boolean };
const MapPin_ = dynamic(() => import("./MapPin"), { ssr: false, loading: () => <div className="skeleton h-72 sm:h-80" /> });
/** The first reading of a phone is often rough. It keeps improving for a few seconds, so the best one is used. */
const best = () => new Promise<GeolocationPosition | GeolocationPositionError | null>((ok) => {
  if (!("geolocation" in navigator)) return ok(null);
  let top: GeolocationPosition | null = null, over = false, id = 0; const end = (r: GeolocationPosition | GeolocationPositionError | null) => { if (over) return; over = true; navigator.geolocation.clearWatch(id); ok(r); };
  id = navigator.geolocation.watchPosition((p) => { if (!top) setTimeout(() => end(top), 5000); if (!top || p.coords.accuracy < top.coords.accuracy) top = p; if (p.coords.accuracy <= 25) end(p); }, (e) => { if (e.code === 1 || !top) end(top ?? e); }, { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 });
});
/** Asks in plain words first. The browser's permission box opens only after the shopper taps yes. */
export function Locate({ title, body, spot, onFound, onClear }: { title: string; body: string; spot: Spot | null; onFound: (s: Spot, f: Found) => void; onClear: () => void }) {
  const [state, set] = useState<"ask" | "busy" | "no" | "full" | "area" | "part">("ask"), [err, setErr] = useState(""), t = useT(), from = useRef<Spot | null>(null), turn = useRef(0);
  const find = async () => {
    set("busy"); setErr("");
    const got = await best();
    if (!got || !("coords" in got)) { set("ask"); return setErr(got && got.code === 1 ? "Location is blocked in your browser. Allow it in the browser settings, or type your address." : "We couldn’t read your location. Please type your address."); }
    const s = { lat: got.coords.latitude, lng: got.coords.longitude, accuracy: Math.min(1e6, got.coords.accuracy) };
    // The position itself is worth keeping even when no address can be found for it.
    const f = await api<Found>("/api/locate", "POST", { lat: s.lat, lng: s.lng }).catch(() => ({ address: "", city: "", district: "", exact: false }));
    from.current = s; onFound(s, f); set(f.exact ? "full" : f.address ? "area" : "part");
  };
  const drag = async (lat: number, lng: number) => { const s = { lat, lng, accuracy: 5 }, id = ++turn.current, f = await api<Found>("/api/locate", "POST", { lat, lng }).catch(() => ({ address: "", city: "", district: "", exact: false })); if (id === turn.current) { onFound(s, f); set(f.exact ? "full" : f.address ? "area" : "part"); } };
  if (state === "no") return null;
  if (spot) return <div className="mb-6"><div role="status" className="flex items-start gap-3 rounded-2xl bg-good-soft p-4 text-sm"><MapPin size={18} className="mt-0.5 shrink-0 text-good" /><span className="flex-1"><strong className="block font-semibold"><T>Location attached to this order</T></strong><T>{state === "full" ? "We filled in your address. Please check it and add your house number." : state === "area" ? "We know your area. Please add the village, road or house." : "Your location is attached. Please type your house and road."}</T></span><button type="button" aria-label={t("Remove location")} className="-m-1.5 grid size-10 shrink-0 place-items-center" onClick={() => { onClear(); set("ask"); }}><X size={16} /></button></div>
    <div className="mt-3 rounded-[24px] border border-line p-3"><p className="px-2 pb-3 pt-1 text-sm"><strong className="block font-semibold"><T>{spot.accuracy > 300 ? "This place is approximate. Move the pin to your door." : "Move the pin to your door"}</T></strong><span className="text-smoke"><T>Drag the pin or tap the map. Your address changes with it.</T></span></p><MapPin_ lat={(from.current ?? spot).lat} lng={(from.current ?? spot).lng} accuracy={(from.current ?? spot).accuracy} label={t("Move the pin to your door")} onMove={drag} /></div></div>;
  return (
    <div className="mb-6 rounded-[24px] bg-blush p-5 sm:p-6">
      <p className="flex items-start gap-3"><span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-clay-deep"><span aria-hidden className="absolute inset-0 rounded-full bg-clay/40 motion-safe:animate-ping" /><LocateFixed size={20} className="relative" /></span><span><strong className="block font-serif text-xl font-normal leading-snug tracking-tight"><T>{title}</T></strong><span className="mt-1 block text-sm text-smoke"><T>{body}</T></span></span></p>
      <div className="mt-4 flex flex-wrap gap-2 sm:pl-14"><button type="button" className="btn btn-ink min-h-11" disabled={state === "busy"} onClick={find}>{state === "busy" && <Spinner />}<T>{state === "busy" ? "Finding your location" : "Yes, use my location"}</T></button><button type="button" className="btn min-h-11" disabled={state === "busy"} onClick={() => set("no")}><T>No, I’ll type it</T></button></div>
      {err && <p role="alert" className="mt-3 text-sm text-bad sm:pl-14"><T>{err}</T></p>}
    </div>
  );
}
/** What the browser is willing to say about the device. Battery is only shared by Chrome, Edge and Samsung Internet. */
export async function deviceInfo() {
  const n = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }>; connection?: { effectiveType?: string }; userAgentData?: { platform?: string } };
  const b = await Promise.race([n.getBattery?.().catch(() => undefined), new Promise<undefined>((r) => setTimeout(r, 800))]);
  return { battery: b ? Math.round(b.level * 100) : null, charging: b?.charging ?? null, screen: `${screen.width}x${screen.height}`.slice(0, 20), platform: (n.userAgentData?.platform || n.platform || "").slice(0, 60), language: n.language?.slice(0, 20) ?? null, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone?.slice(0, 60) ?? null, network: n.connection?.effectiveType?.slice(0, 20) ?? null };
}
