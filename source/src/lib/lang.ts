export const LANGS = { en: "English", bn: "বাংলা", ko: "한국어" } as const;
export type Lang = keyof typeof LANGS;
export const isLang = (x: unknown): x is Lang => typeof x === "string" && Object.hasOwn(LANGS, x);
export const LANG_COOKIE = "kt_lang", THEME_COOKIE = "kt_theme";
export const langOfCountry = (c: string | null): Lang | null => (c ? (c === "BD" ? "bn" : c === "KR" ? "ko" : "en") : null);
/** Used when no proxy tells us the country. The clock's zone is known to the browser without asking anyone. */
export const langOfZone = (z: string): Lang => (z === "Asia/Dhaka" || z === "Asia/Dacca" ? "bn" : z === "Asia/Seoul" ? "ko" : "en");
