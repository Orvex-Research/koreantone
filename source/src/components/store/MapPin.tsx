import { useEffect, useRef } from "react";
import * as L from "leaflet";
/** A small street map. The shopper moves the pin to the exact door, because phones are often off by a few houses and computers by whole towns. */
export default function MapPin({ lat, lng, accuracy, label, onMove }: { lat: number; lng: number; accuracy: number; label: string; onMove: (lat: number, lng: number) => void }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), move = useRef(onMove); move.current = onMove;
  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false, attributionControl: true }).setView([lat, lng], accuracy > 5000 ? 12 : accuracy > 500 ? 15 : 17); map.current = m;
    // OpenStreetMap only serves real websites. While the shop is opened from a folder, another map is shown so it can be tried out.
    if (location.protocol === "file:") L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Tiles &copy; Esri" }).addTo(m);
    else L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, referrerPolicy: "strict-origin-when-cross-origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    const icon = L.divIcon({ className: "", iconSize: [44, 52], iconAnchor: [22, 50], html: '<svg viewBox="0 0 44 52" width="44" height="52" style="filter:drop-shadow(0 6px 8px #0005)"><path d="M22 50C22 50 40 32 40 19A18 18 0 1 0 4 19C4 32 22 50 22 50Z" fill="var(--color-ink)" stroke="#fff" stroke-width="2.5"/><circle cx="22" cy="19" r="6.5" fill="var(--color-gold)"/></svg>' });
    const pin = L.marker([lat, lng], { draggable: true, autoPan: true, icon, alt: label, title: label, keyboard: true }).addTo(m), done = (p: L.LatLng) => move.current(p.lat, p.lng);
    if (accuracy > 30 && accuracy < 20000) L.circle([lat, lng], { radius: accuracy, color: "#c4866a", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(m);
    pin.on("dragend", () => done(pin.getLatLng())); m.on("click", (e) => { pin.setLatLng(e.latlng); done(e.latlng); });
    const r = new ResizeObserver(() => m.invalidateSize()); r.observe(box.current!); return () => { r.disconnect(); m.remove(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} data-lenis-prevent className="isolate h-72 w-full overflow-hidden rounded-[20px] bg-ivory sm:h-80" />;
}
