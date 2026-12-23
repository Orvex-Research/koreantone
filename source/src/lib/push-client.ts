"use client";
import { api, ApiError } from "./client";
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
export const canPush = () => typeof window !== "undefined" && location.protocol !== "file:" && window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const TAB = "kt-alerts-tab";
/** Alerts shown by an open admin tab. They need no server function, and stop when the last admin tab is closed. */
export const tabAlerts = () => { try { return canPush() && Notification.permission === "granted" && localStorage.getItem(TAB) === "1"; } catch { return false; } };
const tab = (on: boolean) => { try { if (on) localStorage.setItem(TAB, "1"); else localStorage.removeItem(TAB); } catch { /* private mode */ } };
/** The icon chosen under Logo & colours, or the built-in one. */
export const noteIcon = () => { try { const i = JSON.parse(localStorage.getItem("kt-boot") ?? "{}").settings?.brand?.icon as string | undefined; if (i) return new URL(i.replace(/^\/(?!\/)/, ""), document.baseURI).href; } catch { /* the built-in one */ } return new URL("icons/icon-192.png", document.baseURI).href; };
export async function showHere(title: string, body: string, href: string, tag: string) { const g = await navigator.serviceWorker.getRegistration() ?? await navigator.serviceWorker.register("sw.js"); await g.showNotification(title, { body, icon: noteIcon(), tag, requireInteraction: true, data: { href } }); }
export async function pushOn() { if (!canPush() || Notification.permission !== "granted") return false; return !!(await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()); }
/** Must run from a tap: browsers only show the permission box then. */
export async function enablePush(extra: { staff?: boolean; order?: { number: string; key: string } } = {}): Promise<"full" | "tab" | void> {
  if (!canPush()) throw new ApiError("This browser can’t receive notifications.", 0);
  if ((await Notification.requestPermission()) !== "granted") throw new ApiError("Notifications are blocked in your browser settings.", 0);
  await navigator.serviceWorker.register("sw.js");
  const reg = await navigator.serviceWorker.ready, { key } = await api<{ key: string }>("/api/push").catch((e) => { if (e.status === 503) return { key: "" }; throw e; });
  if (!key) { if (extra.staff) { tab(true); return "tab"; } return; } // the bell and cards in the shop still work
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  const j = sub.toJSON();
  await api("/api/push", "POST", { endpoint: sub.endpoint, keys: j.keys, ...extra });
  if (extra.staff) tab(false);
  return "full";
}
export async function disablePush() {
  tab(false);
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (sub) { await api("/api/push", "DELETE", { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
}
