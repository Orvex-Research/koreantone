"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Empty } from "../ui";
import { useState } from "react";
import { DeleteButton, useAct } from "./client";
import { MediaPicker, Uploader } from "./FieldForm";
export function MediaUpload() { const r = useRouter(); return <Uploader label="Upload files" onDone={() => r.refresh()} />; }
export function MediaGrid({ items }: { items: { id: string; url: string; name: string; kind: string; size: number; width: number | null; height: number | null }[] }) {
  if (!items.length) return <Empty title="No files yet" body="Upload JPG, PNG, WebP or AVIF images, MP4 or WebM videos, and GLB models." />;
  return <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">{items.map((m) => <li key={m.id} className="overflow-hidden rounded-[20px] border border-line bg-white"><div className="relative grid aspect-square place-items-center bg-ivory">{m.kind === "image" ? <Image src={m.url} alt={m.name} fill sizes="240px" className="object-cover" /> : m.kind === "video" ? <video src={m.url} controls className="size-full object-cover" /> : <span className="text-smoke">3D model</span>}</div><div className="flex items-center gap-1 py-2 pl-4 pr-1"><div className="min-w-0 flex-1 text-sm"><p className="truncate">{m.name}</p><p className="text-xs text-smoke">{m.width ? `${m.width} × ${m.height}, ` : ""}{m.size > 1048576 ? `${(m.size / 1048576).toFixed(1)} MB` : `${Math.ceil(m.size / 1024)} KB`}</p></div><DeleteButton url="/api/admin/media" id={m.id} name={m.name} /></div></li>)}</ul>;
}
/** The photographs that came with the site: swap one everywhere it appears, or take it away. */
export function SitePhotos({ items }: { items: string[] }) {
  const [from, setFrom] = useState<string | null>(null), a = useAct();
  if (!items.length) return null;
  return (
    <section className="mb-10"><h2 className="text-2xl tracking-tight">Photos that came with the site</h2><p className="mb-5 mt-1.5 text-smoke">Replace puts your photo everywhere this one is used. Remove takes it off every page.</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">{items.map((u) => <li key={u} className="overflow-hidden rounded-[20px] border border-line bg-white"><div className="relative aspect-4/3 bg-ivory"><Image src={u} alt={u.slice(8, -5)} fill sizes="240px" className="object-cover" /></div><div className="flex p-1.5"><button type="button" aria-label={`Replace ${u.slice(8, -5)}`} className="btn min-h-10 flex-1 px-2 text-sm hover:bg-ivory" disabled={a.busy} onClick={() => setFrom(u)}>Replace</button><button type="button" aria-label={`Remove ${u.slice(8, -5)}`} className="btn min-h-10 flex-1 px-2 text-sm text-bad hover:bg-bad-soft" disabled={a.busy} onClick={() => { if (confirm("Remove this photo from every page?")) void a.run("/api/admin/photos", "POST", { from: u, to: null, hide: true }, "Photo removed"); }}>Remove</button></div></li>)}</ul>
      <MediaPicker kind="image" open={!!from} onClose={() => setFrom(null)} onPick={(u) => { if (from && u[0] !== from) void a.run("/api/admin/photos", "POST", { from, to: u[0], hide: true }, "Photo replaced"); }} />
      <h2 className="mb-5 mt-10 text-2xl tracking-tight">Your files</h2></section>
  );
}
