"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BadgePercent, Bell, BookOpen, Box, Boxes, ChartNoAxesColumn, ChartSpline, CreditCard, FileClock, FlaskConical, Globe, Image as Img, Languages, Megaphone, Radio, ShieldAlert, ClipboardCheck, LayoutDashboard, LayoutTemplate, LogOut, Menu, Package, Palette, PanelsTopLeft, ScrollText, Settings, ShieldCheck, ShoppingCart, Star, Tags, TextCursorInput, Truck, UserCog, Users, X } from "lucide-react";
import type { Permission } from "@/lib/permissions";
import { api } from "@/lib/client";
import { toHref } from "@/web/url";
import { cx } from "@/lib/format";
import { ThemeToggle } from "../store/Prefs";
import { OrderBell } from "./Control";
import { Logo } from "../Brand";
import { Dialog } from "../ui";

type Item = [string, string, typeof Bell, Permission | null];
export const NAV: [string, Item[]][] = [
  ["", [["Dashboard", "", LayoutDashboard, "dashboard.view"], ["Analytics", "/analytics", ChartNoAxesColumn, "dashboard.view"], ["Visitors", "/visitors", Radio, "dashboard.view"], ["Notifications", "/notifications", Bell, null]]],
  ["Sales", [["Orders", "/orders", ShoppingCart, "orders.view"], ["Customers", "/customers", Users, "customers.view"], ["Security", "/security", ShieldAlert, "customers.view"], ["Offers", "/offers", Megaphone, "marketing.manage"], ["Coupons", "/coupons", BadgePercent, "coupons.manage"], ["Reviews", "/reviews", Star, "reviews.manage"]]],
  ["Catalogue", [["Products", "/products", Package, "products.manage"], ["Categories", "/categories", Tags, "catalog.manage"], ["Brands", "/brands", PanelsTopLeft, "catalog.manage"], ["Ingredients", "/ingredients", FlaskConical, "catalog.manage"], ["Inventory", "/inventory", Boxes, "inventory.manage"]]],
  ["Content", [["Homepage builder", "/homepage", LayoutTemplate, "content.manage"], ["3D studio", "/studio", Box, "content.manage"], ["Pages & menus", "/pages", TextCursorInput, "content.manage"], ["Banners", "/banners", ScrollText, "content.manage"], ["Journal", "/posts", BookOpen, "content.manage"], ["Media library", "/media", Img, "content.manage"]]],
  ["Settings", [["Logo & colours", "/appearance", Palette, "settings.manage"], ["Language & dark mode", "/display", Languages, "settings.manage"], ["Website", "/settings", Settings, "settings.manage"], ["Orders & checkout", "/checkout", ClipboardCheck, "settings.manage"], ["Payments", "/payments", CreditCard, "settings.manage"], ["Shipping", "/shipping", Truck, "settings.manage"], ["SEO", "/seo", Globe, "settings.manage"], ["Google & Facebook", "/tracking", ChartSpline, "settings.manage"], ["Admin users", "/staff", UserCog, "staff.manage"], ["Roles & permissions", "/roles", ShieldCheck, "staff.manage"], ["Activity logs", "/logs", FileClock, "logs.view"]]],
];

export function Shell({ admin, unread: un, pending: pe, alerts, children }: { alerts: { ring: boolean; ringSeconds: number }; admin: { name: string; role: string; permissions: Permission[] }; unread: number; pending: number; children: React.ReactNode }) {
  const path = usePathname(), [open, setOpen] = useState(false), [[unread, pending], setCounts] = useState([un, pe]);
  useEffect(() => setCounts([un, pe]), [un, pe]);
  // The menu goes at the very press, the next page is drawn when it is gone.
  useEffect(() => { const f = () => setOpen(false); f(); addEventListener("kt:leave", f); return () => removeEventListener("kt:leave", f); }, [path]);
  useEffect(() => { const m = matchMedia("(min-width: 1024px)"), f = () => { if (m.matches) setOpen(false); }; m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  const nav = (
    <nav aria-label="Admin" className="space-y-6 pb-6">
      {NAV.map(([g, items]) => { const mine = items.filter(([, , , p]) => !p || admin.permissions.includes(p)); return mine.length ? (
        <div key={g}>{g && <p className="mb-1.5 px-3 font-serif text-sm text-gold-soft/80">{g}</p>}<ul>{mine.map(([t, h, I]) => { const url = `/admin${h}`, on = h ? path.startsWith(url) : path === "/admin", n = h === "/notifications" ? unread : h === "/orders" ? pending : 0; return <li key={h}><Link href={url} aria-current={on ? "page" : undefined} className={cx("flex min-h-10 items-center gap-3 rounded-xl px-3 text-[0.92rem] transition duration-300 ease-silk", !on && "hover:translate-x-1", on ? "gilt font-semibold text-ink" : "text-white/80 hover:bg-white/10 hover:text-white")}><I size={17} strokeWidth={1.7} />{t}{n > 0 && <span className={cx("ml-auto rounded-full px-2 text-xs font-semibold leading-5", on ? "bg-ink text-white" : "bg-gold-soft text-ink")}>{n}</span>}</Link></li>; })}</ul></div>) : null; })}
    </nav>
  );
  const me = (
    <div className="flex items-center gap-2 border-t border-white/15 pt-4 text-white"><Link href="/admin/profile" className="min-w-0 flex-1 rounded-xl px-3 py-1.5 hover:bg-white/10"><span className="block truncate text-sm font-semibold">{admin.name}</span><span className="block text-xs text-white/65">{admin.role}</span></Link><ThemeToggle cookie="kt_admin_theme" className="grid size-11 place-items-center rounded-full hover:bg-white/10" /><button aria-label="Sign out" title="Sign out" className="grid size-11 place-items-center rounded-full hover:bg-white/10" onClick={async () => { await api("/api/admin/auth", "DELETE").catch(() => {}); location.assign(toHref("/admin/login")); }}><LogOut size={18} /></button></div>
  );
  return (
    <div className="min-h-svh bg-mist bg-[radial-gradient(50rem_26rem_at_100%_0,var(--color-blush),transparent_70%)] bg-no-repeat lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-svh lacquer flex-col p-4 text-white lg:flex"><Link href="/admin" aria-label="Dashboard" className="mb-6 block px-3 pt-3"><Logo light /></Link><div className="no-bar flex-1 overflow-y-auto">{nav}</div>{me}</aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-15 items-center gap-2 border-b border-line bg-white/85 px-4 backdrop-blur lg:hidden"><button aria-label="Open menu" className="grid size-11 place-items-center" onClick={() => setOpen(true)}><Menu size={20} /></button><Logo max={170} /><Link href="/admin/notifications" aria-label={`Notifications, ${unread} unread`} className="relative ml-auto grid size-11 place-items-center"><Bell size={19} />{unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-clay-deep" />}</Link></header>
        <main className="mx-auto max-w-[88rem] px-4 py-7 md:px-8 md:py-10">{children}</main>
      </div>
      <OrderBell ring={alerts.ring} seconds={alerts.ringSeconds} onCounts={(a, b) => setCounts([a, b])} />
      <Dialog keep open={open} onClose={() => setOpen(false)} title="Admin menu" side="left" className="w-[min(25rem,94vw)]! rounded-r-[28px]"><div className="lacquer flex min-h-full flex-col text-white">
        <div className="sticky top-0 z-10 flex items-center gap-3 bg-[#0d1417]/85 px-5 py-3.5 backdrop-blur-md"><span className="min-w-0 flex-1"><Logo light /></span><button type="button" aria-label="Close" className="grid size-11 place-items-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/25" onClick={() => setOpen(false)}><X size={20} /></button></div>
        <nav aria-label="Admin" className="flex-1 space-y-6 px-4 pb-6 pt-3">{NAV.map(([g, items]) => { const mine = items.filter(([, , , p]) => !p || admin.permissions.includes(p)); return mine.length ? (
          <div key={g}>{g && <p className="mb-2 px-1 font-serif text-[0.95rem] text-gold-soft">{g}</p>}<ul className="grid grid-cols-2 gap-2">{mine.map(([t, h, I]) => { const url = `/admin${h}`, on = h ? path.startsWith(url) : path === "/admin", n = h === "/notifications" ? unread : h === "/orders" ? pending : 0; return (
            <li key={h}><Link href={url} aria-current={on ? "page" : undefined} className={cx("relative flex h-full min-h-14 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-[0.86rem] leading-tight transition active:scale-[0.97]", on ? "gilt font-semibold text-[#211517]" : "bg-white/8 text-white/90 hover:bg-white/15")}><span className={cx("grid size-8 shrink-0 place-items-center rounded-xl", on ? "bg-white/45" : "bg-white/10 text-gold-soft")}><I size={16} strokeWidth={1.8} /></span><span className="min-w-0">{t}</span>{n > 0 && <span className="absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#e5484d] px-1.5 text-[0.68rem] font-bold text-white">{n}</span>}</Link></li>); })}</ul></div>) : null; })}</nav>
        <div className="sticky bottom-0 bg-[#0d1417]/85 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] backdrop-blur-md [&>div]:pt-3">{me}</div>
      </div></Dialog>
    </div>
  );
}
