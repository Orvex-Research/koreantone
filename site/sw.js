/* Shows notifications. It caches nothing, so the shop is always fresh. */
/* "/product/rose-serum" is written as product.html?p=rose-serum in this folder of plain files. */
const bare = (u) => u.replace(/(index)?\.html(?=[?#]|$)/, "");
const file = (h) => { if (!h.startsWith("/")) return h; const u = new URL(h, "http://x"), [a, ...r] = u.pathname.split("/").filter(Boolean); if (!a) return "index.html"; const p = r.join("/"); if (p) u.searchParams.set("p", (a === "admin" ? "/" : "") + decodeURIComponent(p)); return `${a}.html${u.search}${u.hash}`; };
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { title: "New message", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "New message", { body: d.body || "", icon: d.icon || "icons/icon-192.png", badge: d.icon || "icons/icon-48.png", image: d.image, tag: d.tag, renotify: !!d.tag, requireInteraction: !!d.ring, vibrate: d.ring ? [300, 120, 300, 120, 500] : [120], data: { href: d.href || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(file(e.notification.data.href), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => { const open = all.find((c) => bare(c.url) === bare(url)); return open ? open.focus() : self.clients.openWindow(url); }));
});
