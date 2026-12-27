"use client";
import { T, useT } from "@/components/I18n";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Box, Play, Star } from "lucide-react";
import type { ModelConfig } from "../three/ProductModel";
import { Safe3D } from "../three/Safe3D";
import type { Described } from "@/lib/describe";
import { api, ApiError, useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import { FormError, Labelled, Submit, TextField, useForm } from "../ui";
import { HoverZoom, Lightbox } from "./Gallery";
const Viewer3D = dynamic(() => import("../three/Viewer3D"), { ssr: false, loading: () => <div className="skeleton size-full" /> });

export function ProductMedia({ images, model, video, spots }: { images: { url: string; alt: string }[]; model: ModelConfig | null; video: string | null; spots: { title: string; text: string }[] }) {
  const t = useT();
  const [at, show] = useState<number | "3d" | "video">(0), [moved, setMoved] = useState(false), [full, setFull] = useState<number | null>(null), x0 = useRef<number | null>(null);
  const setAt = (x: typeof at) => { setMoved(true); show(x); };
  const thumb = (on: boolean) => cx("relative grid aspect-4/5 w-17 shrink-0 place-items-center overflow-hidden rounded-2xl bg-ivory transition", on ? "ring-1 ring-ink ring-offset-2" : "opacity-65 hover:opacity-100");
  const step = (d: number) => typeof at === "number" && setAt((at + d + images.length) % images.length);
  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row">
      <div className="no-bar flex gap-3 overflow-x-auto p-1 md:flex-col md:overflow-visible" role="group" aria-label={t("Product media")}>
        {images.map((m, i) => <button key={m.url} type="button" aria-pressed={at === i} aria-label={`Image ${i + 1}`} onClick={() => setAt(i)} className={thumb(at === i)}><Image src={m.url} alt="" fill sizes="68px" loading={i < 4 ? "eager" : "lazy"} className="object-cover" /></button>)}
        {model && <button type="button" aria-pressed={at === "3d"} onClick={() => setAt("3d")} className={thumb(at === "3d")}><span className="grid place-items-center gap-1 text-xs font-semibold"><Box size={19} />360°</span></button>}
        {video && <button type="button" aria-pressed={at === "video"} onClick={() => setAt("video")} className={thumb(at === "video")}><span className="grid place-items-center gap-1 text-xs font-semibold"><Play size={18} /><T>Video</T></span></button>}
      </div>
      <div data-zoom-to className="relative aspect-4/5 min-w-0 lg:max-h-[max(26rem,calc(100svh-9.5rem))] flex-1 touch-pan-y overflow-hidden rounded-[28px] bg-ivory" onTouchStart={(e) => { x0.current = e.touches[0]!.clientX; }} onTouchEnd={(e) => { if (x0.current === null || typeof at !== "number") return; const d = e.changedTouches[0]!.clientX - x0.current; if (Math.abs(d) > 50) step(d > 0 ? -1 : 1); }}>
        {at === "3d" && model ? <Safe3D asked className="size-full" fallback={<p className="grid size-full place-items-center p-8 text-center text-smoke"><T>{"Your browser can’t show the 3D view. The photographs show the product from several angles."}</T></p>}><Viewer3D model={model} spots={spots} className="size-full" /></Safe3D>
          : at === "video" && video ? <video src={video} controls playsInline className="size-full object-cover" />
          : images[at as number] ? <div key={at} className={cx("absolute inset-0", moved && "page-in")}><HoverZoom img={images[at as number]!} priority sizes="(min-width: 1024px) 50vw, 94vw" onOpen={() => setFull(at as number)} /></div> : null}
      </div>
      <Lightbox images={images} index={full} onClose={() => setFull(null)} onIndex={(i) => { setFull(i); setAt(i); }} />
    </div>
  );
}

/** Scroll-led product presentation: the image settles while the benefits pass. */
/** What a shopper reads after the price and the buttons. */
export function Description({ tagline, about: a }: { tagline: string; about: Described }) {
  if (!tagline && !a.text.length && !a.concerns.length && !a.more.length && !a.note.length) return null;
  return (
    <section aria-label="Description" data-description className="mt-10 border-t border-line pt-8">
      <h2 className="font-serif text-2xl tracking-tight"><T>Description</T></h2>
      {tagline && <p className="mt-4 font-serif text-xl font-light leading-snug tracking-tight"><T>{tagline}</T></p>}
      <div className="mt-4 space-y-4 leading-relaxed text-smoke">{a.text.map((x) => <p key={x}><T>{x}</T></p>)}</div>
      {a.more.map((m, i) => <div key={i} className="mt-6">{m.title && <h3 className="font-semibold"><T>{m.title}</T></h3>}<div className="mt-2 space-y-2 leading-relaxed text-smoke">{m.lines.map((x, k) => <p key={k}><T>{x}</T></p>)}</div></div>)}
      {a.concerns.length > 0 && <div className="mt-6"><p className="text-sm font-semibold"><T>Concerns</T></p><ul className="mt-2.5 flex flex-wrap gap-2">{a.concerns.map((v) => <li key={v} className="rounded-full bg-ivory px-3.5 py-1.5 text-sm"><T>{v}</T></li>)}</ul></div>}
      {a.note.length > 0 && <div className="mt-6 rounded-2xl bg-ivory px-4 py-3.5 text-sm leading-relaxed"><p className="font-semibold"><T>Important note</T></p>{a.note.map((x) => <p key={x} className="mt-1 text-smoke"><T>{x}</T></p>)}</div>}
    </section>
  );
}

export function RatingInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const t = useT();
  return <div role="radiogroup" aria-label={t("Rating")} className="-ml-2 flex">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} stars`} onClick={() => onChange(n)} className="grid size-11 place-items-center text-clay-deep transition active:scale-90"><Star size={24} fill={n <= value ? "currentColor" : "none"} strokeWidth={1.4} /></button>)}</div>;
}
export function ReviewForm({ productId, slug, guest }: { productId: string; slug: string; /** the shop takes reviews without an account */ guest: boolean }) {
  const user = useUi((s) => s.user), [open, setOpen] = useState(false), [rating, setRating] = useState(0), [done, setDone] = useState(false);
  const f = useForm(async (d) => { if (!rating) throw new ApiError("Choose a star rating.", 422, { rating: "Choose a rating" }); await api("/api/reviews", "POST", { ...d, rating, productId }); setDone(true); });
  if (done) return <p role="status" className="mt-8 max-w-xs rounded-2xl bg-ivory p-5"><T>{"Thank you. Your review will appear once we’ve read it."}</T></p>;
  if (user === undefined) return null;
  if (!user && !guest) return <Link href={`/login?next=${encodeURIComponent(`/product/${slug}#reviews`)}`} className="btn btn-line mt-8"><T>Sign in to write a review</T></Link>;
  if (!open) return <button className="btn btn-line mt-8" onClick={() => setOpen(true)}><T>Write a review</T></button>;
  return (
    <form {...f.form} className="mt-8 space-y-4">
      <RatingInput value={rating} onChange={setRating} />
      {!user && <TextField label="Name" name="name" required maxLength={60} autoComplete="name" error={f.fields.name} />}
      <TextField label="Title" name="title" maxLength={120} error={f.fields.title} />
      <Labelled label="Your review" required error={f.fields.body}>{(a) => <textarea {...a} name="body" rows={5} maxLength={2000} className="field" />}</Labelled>
      <FormError>{f.error}</FormError><Submit busy={f.busy}><T>Send review</T></Submit>
    </form>
  );
}
