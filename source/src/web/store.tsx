import { createRoot } from "react-dom/client";
import { useEffect, useState, type ReactNode } from "react";
import { BrandProvider } from "../components/Brand";
import { boot, renew } from "../lib/boot";
import { getBrand } from "../lib/brand";
import { getLang } from "../lib/i18n";
import { BASE } from "../lib/mail";
import { configured } from "../lib/sb";
import { getSetting, getShopName, shopName } from "../lib/settings";
import { head, Missing, refresh, Router, settle, type Build, type Meta } from "./router";
import { match, paint, query, Trouble, uncover } from "./shared";
import type { Spot } from "./url";
import Layout from "../app/(store)/layout";
import Fault from "../app/(store)/error";
import NotFound from "../app/(store)/not-found";
import * as Home from "../app/(store)/page";
import * as Shop from "../app/(store)/shop/page";
import * as Product from "../app/(store)/product/[slug]/page";
import * as Category from "../app/(store)/category/[slug]/page";
import * as Collections from "../app/(store)/collections/page";
import * as Brand from "../app/(store)/brand/[slug]/page";
import * as Ingredient from "../app/(store)/ingredient/[slug]/page";
import * as Cart from "../app/(store)/cart/page";
import * as Checkout from "../app/(store)/checkout/page";
import * as Order from "../app/(store)/order/[number]/page";
import * as Login from "../app/(store)/login/page";
import * as Register from "../app/(store)/register/page";
import * as Forgot from "../app/(store)/forgot/page";
import * as Reset from "../app/(store)/reset/page";
import * as AccountLayout from "../app/(store)/account/layout";
import * as Account from "../app/(store)/account/page";
import * as Addresses from "../app/(store)/account/addresses/page";
import * as Reviews from "../app/(store)/account/reviews/page";
import * as Profile from "../app/(store)/account/profile/page";
import * as AccountOrder from "../app/(store)/account/orders/[number]/page";
import * as Track from "../app/(store)/track/page";
import * as About from "../app/(store)/about/page";
import * as Contact from "../app/(store)/contact/page";
import * as Journal from "../app/(store)/journal/page";
import * as Post from "../app/(store)/journal/[slug]/page";
import * as Policy from "../app/(store)/policies/[slug]/page";
import * as Faq from "../app/(store)/faq/page";
import * as Wishlist from "../app/(store)/wishlist/page";
import * as Compare from "../app/(store)/compare/page";

type Page = { default: (p: any) => ReactNode | Promise<ReactNode>; metadata?: Meta; generateMetadata?: (p: any) => Promise<Meta> };
const ROUTES: [string, Page, string?][] = [["/", Home], ["/shop", Shop], ["/product/:slug", Product], ["/category/:slug", Category], ["/collections", Collections], ["/brand/:slug", Brand], ["/ingredient/:slug", Ingredient], ["/cart", Cart], ["/checkout", Checkout], ["/order/:number", Order], ["/login", Login], ["/register", Register], ["/forgot", Forgot], ["/reset", Reset],
  ["/account", Account, "account"], ["/account/addresses", Addresses, "account"], ["/account/reviews", Reviews, "account"], ["/account/profile", Profile, "account"], ["/account/orders/:number", AccountOrder, "account"], ["/track", Track], ["/about", About], ["/contact", Contact], ["/journal", Journal], ["/journal/:slug", Post], ["/policies/:slug", Policy], ["/faq", Faq], ["/wishlist", Wishlist], ["/compare", Compare]];
const view = async (el: ReactNode, key: string) => {
  await paint(); const [brand, labels, { lang }] = await Promise.all([getBrand(), getSetting("labels"), getLang()]); document.documentElement.lang = lang;
  return <BrandProvider brand={brand} labels={labels}>{await settle(<Layout>{[<div key={key} className="page-in">{await settle(el)}</div>]}</Layout>)}</BrandProvider>;
};
const build: Build = async (s: Spot) => {
  await boot(); const m = match(ROUTES, s.pathname); if (!m) throw new Missing();
  const p = { params: Promise.resolve(m.params), searchParams: Promise.resolve(query(s.search)) };
  const [seo, site] = await Promise.all([getSetting("seo"), getSetting("site")]);
  const [el, meta] = await Promise.all([m.page.default(p), m.page.generateMetadata ? m.page.generateMetadata(p) : m.page.metadata ?? {}]);
  head(meta, { title: seo.title, template: seo.titleTemplate.includes("%s") ? seo.titleTemplate : `%s – ${shopName(site, seo)}`, description: seo.description, image: seo.ogImage, index: seo.index, site: shopName(site, seo), canonical: BASE, verify: { "google-site-verification": seo.googleVerification, "msvalidate.01": seo.bingVerification, "facebook-domain-verification": seo.facebookVerification } });
  return view(m.group === "account" ? <AccountLayout.default>{el}</AccountLayout.default> : el, s.pathname);
};
function Broken({ e, again }: { e: unknown; again: () => void }) { console.error(e); return <Trouble title="We can’t open the shop right now" text={e instanceof Error ? e.message : "Please try again in a moment."} />; void again; }
const fail = (e: unknown, again: () => void) => { if (e instanceof Missing) { void getShopName().then((n) => { document.title = `Page not found – ${n}`; }); return <Late key="missing" make={() => view(<NotFound />, "404")} />; } console.error(e); return <Late key={Math.random()} make={() => view(<Fault error={e as Error} reset={again} />, "error")} or={<Broken e={e} again={again} />} />; };
function Late({ make, or }: { make: () => Promise<ReactNode>; or?: ReactNode }) { const [v, set] = useState<ReactNode>(null); useEffect(() => { make().then(set, () => set(or ?? null)); }, []); return v; } // eslint-disable-line react-hooks/exhaustive-deps

const root = createRoot(document.getElementById("root")!);
if (!configured) { uncover(); root.render(<Trouble title="One step left: connect Supabase" text="Open config.js in a text editor and put in your project’s address and public key. The guide shows where to find both." />); }
else root.render(<Router build={build} fail={fail} first={() => { uncover(); void renew(false).then((changed) => { if (changed) refresh(); }).catch(() => {}); }} />);
