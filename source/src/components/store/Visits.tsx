"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { rpc } from "@/lib/sb";
const mine = () => { let v = ""; try { v = localStorage.getItem("kt-visitor") ?? ""; } catch { /* private mode */ } if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join(""); try { localStorage.setItem("kt-visitor", v); } catch { /* counted once per page then */ } } return v; };
/** Where a first visit came from, in one word the owner understands. */
const source = () => { const q = new URLSearchParams(location.search); if (q.get("from") === "qr") return "qr"; if (q.has("fbclid")) return "facebook"; const tag = q.get("utm_source"); if (tag) return tag.toLowerCase().slice(0, 40); try { const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; return !h || h === location.hostname ? "" : /facebook|fb\./.test(h) ? "facebook" : /google/.test(h) ? "google" : /instagram/.test(h) ? "instagram" : h.slice(0, 40); } catch { return ""; } };
/** Counts pages and says every twenty seconds that someone is still here. Order numbers and names are never part of it. */
export function Visits() {
  const full = usePathname(), path = /^\/(order|account)\//.test(full) ? `/${full.split("/")[1]}` : full;
  useEffect(() => {
    const send = (beat: boolean) => void rpc("kt_visit", { d: { v: mine(), path, title: document.title.replace(/ [–|-] [^–|-]*$/, ""), source: beat ? "" : source(), beat } }).catch(() => {});
    // A moment later, so the page has its own title and a quick click-through isn't counted.
    const a = setTimeout(() => send(false), 700), b = setInterval(() => { if (!document.hidden) send(true); }, 20_000), v = () => { if (!document.hidden) send(true); };
    document.addEventListener("visibilitychange", v); return () => { clearTimeout(a); clearInterval(b); document.removeEventListener("visibilitychange", v); };
  }, [path]);
  return null;
}
