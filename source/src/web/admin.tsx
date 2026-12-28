import { createRoot } from "react-dom/client";
import { cloneElement, isValidElement, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { BrandProvider } from "../components/Brand";
import { Toast } from "../components/store/Overlays";
import { Card, Head } from "../components/admin/kit";
import { NAV } from "../components/admin/Shell";
import type { Spot } from "./url";
import { renew } from "../lib/boot";
import { getBrand } from "../lib/brand";
import { configured, server } from "../lib/sb";
import { getSetting, getShopName } from "../lib/settings";
import { match, paint, query, Trouble, uncover } from "./shared";
import { Missing, refresh, Router, settle, type Build } from "./router";
import Panel from "../app/admin/(panel)/layout";
import * as Login from "../app/admin/login/page";
import * as Dash from "../app/admin/(panel)/page";
import * as Analytics from "../app/admin/(panel)/analytics/page";
import * as Appearance from "../app/admin/(panel)/appearance/page";
import * as Checkout from "../app/admin/(panel)/checkout/page";
import * as Customers from "../app/admin/(panel)/customers/page";
import * as Customer from "../app/admin/(panel)/customers/[id]/page";
import * as Display from "../app/admin/(panel)/display/page";
import * as Homepage from "../app/admin/(panel)/homepage/page";
import * as Inventory from "../app/admin/(panel)/inventory/page";
import * as Logs from "../app/admin/(panel)/logs/page";
import * as Media from "../app/admin/(panel)/media/page";
import * as NoAccess from "../app/admin/(panel)/no-access/page";
import * as Notes from "../app/admin/(panel)/notifications/page";
import * as Offers from "../app/admin/(panel)/offers/page";
import * as Orders from "../app/admin/(panel)/orders/page";
import * as Order from "../app/admin/(panel)/orders/[id]/page";
import * as Pages from "../app/admin/(panel)/pages/page";
import * as Payments from "../app/admin/(panel)/payments/page";
import * as Products from "../app/admin/(panel)/products/page";
import * as Product from "../app/admin/(panel)/products/[id]/page";
import * as Profile from "../app/admin/(panel)/profile/page";
import * as Reviews from "../app/admin/(panel)/reviews/page";
import * as Roles from "../app/admin/(panel)/roles/page";
import * as Security from "../app/admin/(panel)/security/page";
import * as Tracking from "../app/admin/(panel)/tracking/page";
import * as Seo from "../app/admin/(panel)/seo/page";
import * as Settings from "../app/admin/(panel)/settings/page";
import * as Staff from "../app/admin/(panel)/staff/page";
import * as Visitors from "../app/admin/(panel)/visitors/page";
import * as Studio from "../app/admin/(panel)/studio/page";
import * as Model from "../app/admin/(panel)/studio/[id]/page";
import * as Resource from "../app/admin/(panel)/[resource]/page";
type Page = { default: (p: any) => ReactNode | Promise<ReactNode> };
const ROUTES: [string, Page, string?][] = [["/admin/login", Login, "bare"], ["/admin", Dash], ["/admin/analytics", Analytics], ["/admin/appearance", Appearance], ["/admin/checkout", Checkout], ["/admin/customers", Customers], ["/admin/customers/:id", Customer], ["/admin/display", Display], ["/admin/homepage", Homepage], ["/admin/inventory", Inventory], ["/admin/logs", Logs], ["/admin/media", Media], ["/admin/no-access", NoAccess], ["/admin/notifications", Notes], ["/admin/offers", Offers], ["/admin/orders", Orders], ["/admin/orders/:id", Order], ["/admin/pages", Pages], ["/admin/payments", Payments], ["/admin/products", Products], ["/admin/products/:id", Product], ["/admin/profile", Profile], ["/admin/reviews", Reviews], ["/admin/roles", Roles], ["/admin/security", Security], ["/admin/seo", Seo], ["/admin/tracking", Tracking], ["/admin/settings", Settings], ["/admin/staff", Staff], ["/admin/visitors", Visitors], ["/admin/studio", Studio], ["/admin/studio/:id", Model], ["/admin/:resource", Resource]];
let shell: ReactElement | null = null, wrap: ((n: ReactNode) => ReactNode) | null = null;
/** The menu around every page. Its counts are kept up to date by the bell, so moving around doesn't wait for them again. */
const panel = async (again: boolean) => { if (!shell || again) { const r = await settle(<Panel>{[]}</Panel>); if (isValidElement(r)) shell = r; } return shell!; };
const frame = async (el: ReactNode | Promise<ReactNode>, bare = false, path = "", again = false) => {
  await paint(); const [brand, labels, site, body, menu] = await Promise.all([getBrand(), getSetting("labels"), getShopName(), el, bare ? null : panel(again)]); document.title = `Admin – ${site}`;
  wrap = (n) => <BrandProvider brand={brand} labels={labels}>{n}<Toast /></BrandProvider>;
  return wrap(menu ? cloneElement(menu, {}, <div key={path} className="admin-in">{body}</div>) : body);
};
const build: Build = async (s, again) => {
  const m = match(ROUTES, s.pathname); if (!m) throw new Missing();
  const page = (async () => settle(await m.page.default({ params: Promise.resolve(m.params), searchParams: Promise.resolve(query(s.search)) })))(); page.catch(() => {}); // told below
  return frame(page, m.group === "bare", s.pathname, again);
};
const NAMES = new Map<string, string>(NAV.flatMap(([, l]) => l.map(([t, h]) => [`/admin${h}`, t] as const)));
/** What stands on the screen between a click and the answer: the menu, the page's name and grey blocks. */
const wait = (s: Spot) => shell && wrap && s.pathname !== "/admin/login" ? wrap(cloneElement(shell, {}, <div key={`${s.pathname}…`} aria-busy="true"><p className="text-4xl font-light tracking-tight font-serif">{NAMES.get(s.pathname) ?? <span className="skeleton inline-block h-9 w-56" />}</p><div className="skeleton mt-3 h-4 w-72 max-w-full" /><div className="mt-9 grid gap-5 md:grid-cols-2"><div className="skeleton h-64" /><div className="skeleton h-64" /></div><div className="skeleton mt-5 h-40" /></div>)) : null;
function Fail({ e, again }: { e: unknown; again: () => void }) {
  const [v, set] = useState<ReactNode>(null), gone = e instanceof Missing;
  useEffect(() => { if (!gone) console.error(e); frame(<><Head title={gone ? "Page not found" : "Something went wrong"} /><Card><p>{gone ? "It may have been deleted." : (e as Error).message}</p>{!gone && <button className="btn btn-ink mt-5" onClick={again}>Try again</button>}</Card></>).then(set, () => set(<Trouble title="We can’t open the admin right now" text={(e as Error).message ?? ""} />)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}
const root = createRoot(document.getElementById("root")!);
if (!configured) { uncover(); root.render(<Trouble title="One step left: connect Supabase" text="Open config.js in a text editor and put in your project’s address and public key." />); }
else root.render(<Router build={build} wait={wait} fail={(e, again) => <Fail key={Math.random()} e={e} again={again} />} first={() => { uncover(); void renew(false).then((c) => { if (c) refresh(); }).catch(() => {}); setTimeout(() => void server({ do: "sweep" }).catch(() => {}), 4000); }} />);
