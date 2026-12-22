import { cookies, headers } from "next/headers";
import { isLang, LANG_COOKIE, langOfCountry, LANGS, type Lang } from "./lang";
import { countryOf } from "./net";
import { getSetting } from "./settings";
import { builtIn } from "./words";

/** The visitor's own choice, then their country, then their browser, then the store's language. */
export async function getLang(): Promise<{ lang: Lang; langs: Lang[]; guess: boolean }> {
  const [d, jar, h] = await Promise.all([getSetting("display"), cookies(), headers()]);
  const langs = (Object.keys(LANGS) as Lang[]).filter((l) => d[l]);
  if (!langs.length) langs.push(d.lang);
  const ok = (l: unknown): l is Lang => isLang(l) && langs.includes(l), base = ok(d.lang) ? d.lang : langs[0]!;
  const mine = jar.get(LANG_COOKIE)?.value;
  if (ok(mine)) return { lang: mine, langs, guess: false };
  if (!d.autoLang) return { lang: base, langs, guess: false };
  const land = langOfCountry(countryOf(h));
  if (ok(land)) return { lang: land, langs, guess: false };
  const first = h.get("accept-language")?.slice(0, 2).toLowerCase();
  if (first !== "en" && ok(first)) return { lang: first, langs, guess: false };
  // Nothing certain. The browser's time zone is checked once the page has loaded.
  return { lang: base, langs, guess: true };
}
/** Only the words of one language are sent with a page. */
export async function getWords(lang: Lang): Promise<Record<string, string>> {
  const mine = (await getSetting("i18n")).words, out: Record<string, string> = {};
  if (lang !== "en") for (const r of builtIn()) out[r.en] = r[lang];
  for (const r of mine) if (lang !== "en" && r[lang]) out[r.en] = r[lang];
  return out;
}
