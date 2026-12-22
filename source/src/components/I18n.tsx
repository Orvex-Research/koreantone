"use client";
import { createContext, useCallback, useContext } from "react";
import type { Lang } from "@/lib/lang";
export type Words = Record<string, string>;
const Ctx = createContext<{ lang: Lang; words: Words }>({ lang: "en", words: {} });
/** The page carries only the words of the language being read. English is the source, so it carries none. */
export const I18nProvider = ({ lang, words, children }: { lang: Lang; words: Words; children: React.ReactNode }) => <Ctx value={{ lang, words }}>{children}</Ctx>;
const compiled = new WeakMap<Words, [RegExp, string[], string][]>();
const fill = (s: string, v?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => String(v?.[k] ?? m));
/** Looks up a sentence. Finished sentences such as "Only 3 left" are matched against "Only {n} left". */
export function say(words: Words, s: string, v?: Record<string, string | number>): string {
  const hit = words[s];
  if (hit) return fill(hit, v);
  if (v) return fill(s, v);
  if (!s || s.length > 200) return s;
  let list = compiled.get(words);
  if (!list) compiled.set(words, list = Object.entries(words).filter(([k]) => k.includes("{")).map(([k, to]) => [new RegExp(`^${k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\w+\}/g, "(.+)")}$`), [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!), to]));
  for (const [re, names, to] of list) { const m = re.exec(s); if (m) return fill(to, Object.fromEntries(names.map((n, i) => [n, words[m[i + 1]!] ?? m[i + 1]!]))); }
  return s;
}
export const useLang = () => useContext(Ctx).lang;
export function useT() { const { words } = useContext(Ctx); return useCallback((s: string, v?: Record<string, string | number>) => say(words, s, v), [words]); }
/** Translated text that can be used from server and client components alike. */
export function T({ children, v }: { children?: string | null; v?: Record<string, string | number> }) { return <>{useT()(children ?? "", v)}</>; }
