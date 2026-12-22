"use client";
import { useT } from "@/components/I18n";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { cx } from "@/lib/format";
import { CloseButton, Dialog } from "../ui";

type Img = { url: string; alt: string };
/** Fullscreen viewer: swipe or arrow keys to move, tap or click to zoom, drag to pan. */
export function Lightbox({ images, index, onClose, onIndex }: { images: Img[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }) {
  const t = useT();
  const [zoom, setZoom] = useState(false), i = index ?? 0, n = images.length;
  const go = (d: number) => { setZoom(false); onIndex((i + d + n) % n); };
  useEffect(() => {
    if (index === null) return void setZoom(false);
    const f = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  const btn = "grid size-12 place-items-center rounded-full bg-white/85 backdrop-blur hover:bg-ink hover:text-white transition";
  return (
    <Dialog open={index !== null} onClose={onClose} title="Product images" side="full">
      <div className="relative h-full overflow-hidden bg-ivory">
        <motion.div key={i} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: zoom ? 2.2 : 1, ...(!zoom && { x: 0, y: 0 }) }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          drag={zoom ? true : "x"} dragConstraints={zoom ? { left: -500, right: 500, top: -600, bottom: 600 } : { left: 0, right: 0 }} dragElastic={zoom ? 0.1 : 0.5}
          onDragEnd={(_, d) => { if (!zoom && Math.abs(d.offset.x) > 70) go(d.offset.x > 0 ? -1 : 1); }} onTap={() => setZoom(!zoom)} className={cx("absolute inset-0 touch-none", zoom ? "cursor-grab" : "cursor-zoom-in")}>
          <Image src={images[i]!.url} alt={images[i]!.alt} fill sizes="100vw" quality={85} className="pointer-events-none object-contain" draggable={false} />
        </motion.div>
        <div className="absolute right-4 top-4 flex gap-2"><button className={btn} aria-label={zoom ? t("Zoom out") : t("Zoom in")} onClick={() => setZoom(!zoom)}>{zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}</button><CloseButton onClick={onClose} className="size-12 bg-white/85" /></div>
        {n > 1 && <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-4"><button className={btn} aria-label={t("Previous image")} onClick={() => go(-1)}><ChevronLeft size={20} /></button><span className="min-w-12 text-center text-sm tabular-nums">{i + 1} / {n}</span><button className={btn} aria-label={t("Next image")} onClick={() => go(1)}><ChevronRight size={20} /></button></div>}
      </div>
    </Dialog>
  );
}
/** Image that magnifies under the pointer. */
export function HoverZoom({ img, priority, sizes, onOpen }: { img: Img; priority?: boolean; sizes: string; onOpen: () => void }) {
  const t = useT();
  const [o, setO] = useState<string | null>(null);
  return (
    <button type="button" aria-label={t("Open image fullscreen")} onClick={onOpen} onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(); setO(`${((e.clientX - b.x) / b.width) * 100}% ${((e.clientY - b.y) / b.height) * 100}%`); }} onPointerLeave={() => setO(null)} className="absolute inset-0 cursor-zoom-in overflow-hidden">
      <Image src={img.url} alt={img.alt} fill priority={priority} sizes={sizes} quality={85} className="object-cover transition-transform duration-500 ease-silk" style={{ transform: o ? "scale(1.8)" : undefined, transformOrigin: o ?? "center" }} />
    </button>
  );
}
