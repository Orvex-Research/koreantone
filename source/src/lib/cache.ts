import { caches, refresh } from "../web/router";
import { IS_ADMIN } from "../web/url";
const DAY = 86_400_000; let turn: ReturnType<typeof setTimeout> | undefined;
const read = (k: string) => { if (IS_ADMIN) return null; try { const r = JSON.parse(localStorage.getItem(k) ?? "null"); return r && Date.now() - r.at < DAY ? (r as { v: unknown }) : null; } catch { return null; } };
const tidy = () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith("kt-c:")) localStorage.removeItem(k); } catch { /* private mode */ } };
const write = (k: string, v: unknown) => { if (IS_ADMIN) return; const s = JSON.stringify({ at: Date.now(), v }); if (s.length > 400_000) return; try { localStorage.setItem(k, s); } catch { tidy(); } };
/** A page seen before opens at once from the browser's own copy while the newest version is fetched. If anything changed, the page is redrawn. Prices and stock are always checked again by the database when someone orders. */
export const cached = <A extends unknown[], R>(key: string, fn: (...a: A) => Promise<R>) => (...a: A): Promise<R> => {
  const k = `kt-c:${key}${JSON.stringify(a)}`, hit = caches.get(k); if (hit && Date.now() - hit.at < 60_000) return hit.v as Promise<R>;
  const old = read(k), live = fn(...a);
  if (!old) { caches.set(k, { at: Date.now(), v: live }); live.then((v) => write(k, v), () => caches.delete(k)); return live; }
  const v = Promise.resolve(old.v as R); caches.set(k, { at: Date.now(), v });
  live.then((n) => { write(k, n); if (JSON.stringify(n) === JSON.stringify(old.v)) return; caches.set(k, { at: Date.now(), v: Promise.resolve(n) }); clearTimeout(turn); turn = setTimeout(() => refresh(true), 120); }, () => {});
  return v;
};
