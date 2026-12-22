"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Globe, Moon, Sun } from "lucide-react";
import { isLang, LANG_COOKIE, LANGS, langOfZone, THEME_COOKIE, type Lang } from "@/lib/lang";
import { cx } from "@/lib/format";
import { useLang, useT } from "../I18n";

const keep = (k: string, v: string) => { try { localStorage.setItem(`ck:${k}`, v); } catch { /* private mode */ } document.cookie = `${k}=${v}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`; };
export function LangSelect({ langs, className }: { langs: Lang[]; className?: string }) {
  const lang = useLang(), t = useT(), r = useRouter();
  if (langs.length < 2) return null;
  return (
    <label className={cx("relative inline-flex min-h-11 items-center gap-1.5 text-sm font-medium", className)}><Globe size={18} aria-hidden /><span className="sr-only">{t("Language")}</span>
      <span aria-hidden>{{ en: "EN", bn: "বাং", ko: "한" }[lang]}</span>
      {/* The native list opens over the short code: a full-size target on phones, and every name is written in its own language. */}
      <select aria-label={t("Language")} value={lang} onChange={(e) => { if (isLang(e.target.value)) { keep(LANG_COOKIE, e.target.value); r.refresh(); } }} className="absolute inset-0 size-full cursor-pointer opacity-0">{langs.map((l) => <option key={l} value={l} className="bg-white text-ink">{LANGS[l]}</option>)}</select>
    </label>
  );
}
export function ThemeToggle({ className, cookie = THEME_COOKIE }: { className?: string; cookie?: string }) {
  const [dark, set] = useState(false), t = useT();
  useEffect(() => set(document.documentElement.dataset.theme === "dark"), []);
  return <button type="button" aria-label={t(dark ? "Light mode" : "Dark mode")} title={t(dark ? "Light mode" : "Dark mode")} className={className} onClick={() => {
    const n = dark ? "light" : "dark", go = () => { document.documentElement.dataset.theme = n; set(!dark); };
    keep(cookie, n);
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(go); else go();
  }}>{dark ? <Sun size={20} /> : <Moon size={20} />}</button>;
}
/** When no proxy named the country, the device's time zone decides once. The visitor can still change it. */
export function LangGuess({ langs }: { langs: Lang[] }) {
  const lang = useLang(), r = useRouter();
  useEffect(() => { const g = langOfZone(Intl.DateTimeFormat().resolvedOptions().timeZone); if (g !== "en" && g !== lang && langs.includes(g)) { keep(LANG_COOKIE, g); r.refresh(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
