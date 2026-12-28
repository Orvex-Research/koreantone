import { own } from "./photos";
import { rpc } from "./sb";
export type Boot = { country: string | null; ip: string; blocked?: boolean; push?: boolean; home?: any[]; banners?: any[]; zones?: any[]; ingredients?: any[]; settings: Record<string, any>; categories: any[]; brands: any[] };
const KEY = "kt-boot"; let now: Promise<Boot> | null = null, saved: string | null = null, at = 0;
const load = async (): Promise<Boot> => { try { const w = window as unknown as { KT_BOOT?: Promise<Boot | null> }, early = w.KT_BOOT ? await w.KT_BOOT : null; w.KT_BOOT = undefined; const b = early?.settings ? own(early) : await rpc<Boot>("kt_boot"); delete b.ingredients; at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* full */ } return b; } catch (e) { if ((e as { status?: number }).status === 403) return { country: null, ip: "", blocked: true, settings: {}, categories: [], brands: [] }; throw e; } };
/** Settings, menus and brands arrive in one request. A returning visitor starts from the last copy while a new one is fetched. */
export function boot(): Promise<Boot> {
  if (now) return now;
  try { saved = localStorage.getItem(KEY); /* a copy from the time it held every ingredient */ if (saved && saved.length > 150_000 && saved.includes('"ingredients":[{')) { const o = JSON.parse(saved); delete o.ingredients; saved = JSON.stringify(o); localStorage.setItem(KEY, saved); } } catch { /* private mode */ }
  if (saved) { now = Promise.resolve(own(JSON.parse(saved) as Boot)); return now; }
  return now = load().catch((e) => { now = null; throw e; });
}
/** Fetches again and says whether anything visible changed. */
export async function renew(force = true): Promise<boolean> { if (!force && Date.now() - at < 20_000) return false; const b = await load(), s = JSON.stringify(b), changed = s !== (saved ?? JSON.stringify(await now)); saved = s; now = Promise.resolve(b); return changed; }
