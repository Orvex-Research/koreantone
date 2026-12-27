"use client";
import { createContext, useContext, useMemo } from "react";
import { useT } from "./I18n";
import type { BrandView } from "@/lib/brand";
import { cx } from "@/lib/format";
import { DEFAULT_LABELS, type Labels } from "@/lib/labels";

const Ctx = createContext<{ brand: BrandView; labels: Labels }>({ brand: { name: "", alt: "", logo: null, icon: null, logoLight: null, ratio: 0, ratioLight: 0, height: 30, line1: "", line2: "", v: "" }, labels: DEFAULT_LABELS });
export const BrandProvider = ({ brand, labels, children }: { brand: BrandView; labels: Labels; children: React.ReactNode }) => <Ctx value={{ brand, labels }}>{children}</Ctx>;
export const useBrand = () => useContext(Ctx).brand;
/** Button texts from the admin, in the reader's language. */
export function useLabels() { const { labels } = useContext(Ctx), t = useT(); return useMemo(() => Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, t(v)])) as Labels, [labels, t]); }

/** The uploaded logo, or the store name in the headline typeface until there is one. `light` is for places that are always dark. Everywhere else dark mode takes the logo for dark backgrounds by itself. */
export function Logo({ light, className, max = 200, scale = 1 }: { light?: boolean; className?: string; max?: number; scale?: number }) {
  const b = useBrand(), src = light ? b.logoLight : b.logo;
  if (!src) return <span className={cx("whitespace-nowrap font-serif leading-none tracking-[-0.03em]", light && "text-white", className)} style={{ fontSize: `clamp(1rem, ${5.1 * scale}vw, ${1.35 * scale}rem)` }}>{b.name}</span>;
  const one = (s: string, ratio: number, when: string) => { const h = Math.min(b.height * scale, max / ratio); return <img key={when} src={s} alt={b.alt} width={Math.round(h * ratio)} height={Math.round(h)} style={{ height: h, width: h * ratio }} className={cx("max-w-none", when, className)} />; };
  if (light || !b.logoLight || b.logoLight === src) return one(src, light ? b.ratioLight : b.ratio, "block");
  return <>{one(src, b.ratio, "logo-day")}{one(b.logoLight, b.ratioLight, "logo-night")}</>;
}
/** The footer can carry its own logo, drawn as it was uploaded. */
export function FooterLogo() { const { brand: b } = useContext(Ctx); if (b.footerOn === false) return null; if (!b.footer) return <Logo light scale={1.25} max={260} />; const h = Math.min(b.height * 1.5, 260 / b.footer.ratio); return <img src={b.footer.src} alt={b.alt} style={{ height: h, width: h * b.footer.ratio }} className="block max-w-none" />; }
/** The very large mark that closes the page: a word, a picture, or nothing. */
export function BottomMark({ word }: { word: string }) {
  const { brand: b } = useContext(Ctx); if (b.bottomOn === false) return null;
  if (b.bottom) return <img src={b.bottom.src} alt={b.alt} className="mx-auto mb-10 block max-h-[34vh] w-auto max-w-[min(86vw,60rem)] object-contain opacity-90" />;
  return <p aria-hidden className="pointer-events-none -mb-[0.24em] select-none whitespace-nowrap text-center font-serif font-light leading-none tracking-[-0.06em] text-white/[0.07]" style={{ fontSize: `${Math.min(30, 189 / Math.max(5, word.length))}vw` }}>{word}</p>;
}
