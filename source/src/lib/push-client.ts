"use client";
import { api, ApiError } from "./client";
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
export const canPush = () => typeof window !== "undefined" && location.protocol !== "file:" && window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export async function pushOn() { if (!canPush() || Notification.permission !== "granted") return false; return !!(await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()); }
/** Must run from a tap: browsers only show the permission box then. */
export async function enablePush(extra: { staff?: boolean; order?: { number: string; key: string } } = {}) {
  if (!canPush()) throw new ApiError("This browser can’t receive notifications.", 0);
  if ((await Notification.requestPermission()) !== "granted") throw new ApiError("Notifications are blocked in your browser settings.", 0);
  await navigator.serviceWorker.register("sw.js");
  const reg = await navigator.serviceWorker.ready, { key } = await api<{ key: string }>("/api/push").catch((e) => { if (e.status === 503 && !extra.staff) return { key: "" }; throw e; });
  if (!key) return; // the bell and cards in the shop still work
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  const j = sub.toJSON();
  await api("/api/push", "POST", { endpoint: sub.endpoint, keys: j.keys, ...extra });
}
export async function disablePush() {
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (sub) { await api("/api/push", "DELETE", { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
}
