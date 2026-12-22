import { T } from "@/components/I18n";
import Image from "next/image";
import Link from "next/link";
import { getBanners, getNav, PAGE_SIZE, searchProducts, type Filters as F } from "@/lib/catalog";
import { appUrl } from "@/lib/mail";
import { Filters } from "./Filters";
import { JsonLd } from "./JsonLd";
import { ProductCard } from "./ProductCard";
import { Empty } from "../ui";
import { TrackView } from "./MetaPixel";
import { listLd } from "@/lib/seo";
import type { Qa } from "@/lib/content";
import { Faq } from "./Faq";
import { Rich } from "./Rich";

export type Query = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const list = (v: string | string[] | undefined) => one(v).split(",").filter(Boolean).slice(0, 20);
const num = (v: string | string[] | undefined) => { const n = parseInt(one(v), 10); return Number.isFinite(n) && n >= 0 ? Math.min(n, 10_000_000) : undefined; };

/** Filtered and searched lists are near-copies, so only the plain list and its pages are offered to search engines. */
export const listRobots = (q: Query, path: string) => {
  const page = Math.max(1, num(q.page) || 1), busy = ["q", "category", "brand", "skin", "min", "max", "stock", "sale", "sort"].some((k) => one(q[k]));
  return { alternates: { canonical: page > 1 && !busy ? `${path}?page=${page}` : path }, ...(busy && { robots: { index: false, follow: true } }) };
};
export async function ShopView({ query, category, brand, ingredient, title, intro, path, crumbs, guide, faq = [] }: { query: Query; category?: string; brand?: string; ingredient?: string; guide?: string; faq?: Qa[]; title: string; intro?: string; path: string; crumbs: [string, string][] }) {
  const f: F = { q: one(query.q), category: category ?? (one(query.category) || undefined), brand: brand ? [brand] : list(query.brand), ingredient, skin: list(query.skin), min: num(query.min), max: num(query.max), stock: one(query.stock) === "1", sale: one(query.sale) === "1", sort: one(query.sort) || "featured", page: num(query.page) || 1 };
  const [res, nav, banners] = await Promise.all([searchProducts(f, PAGE_SIZE), getNav(), path !== "/shop" ? [] : getBanners("SHOP")]);
  const parents = new Set(nav.categories.map((c) => c.parentId)), href = (p: number) => { const s = new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (k === "page" || !v ? [] : [[k, one(v)]]))); if (p > 1) s.set("page", String(p)); return `${path}${s.size ? `?${s}` : ""}`; };
  return (
    <div className="shell pt-8">
      {res.items.length > 0 && <JsonLd data={listLd(title, intro ?? "", path, res.items)} />}
      <Crumbs items={crumbs} />
      <header className="mb-10 mt-6 flex flex-wrap items-end justify-between gap-6 md:mb-14"><h1 className="display-lg"><T>{title}</T></h1>{intro && <p className="max-w-sm text-lg leading-relaxed text-smoke"><T>{intro}</T></p>}</header>
      {f.q && <TrackView event="Search" data={{ search_string: f.q }} />}
      {banners[0] && !f.q && f.page === 1 && <Link href={banners[0].href} className="group relative mb-12 flex min-h-56 items-center overflow-hidden rounded-[28px] bg-blush p-8 md:p-12">{banners[0].image && <Image src={banners[0].image} alt="" fill priority sizes="94vw" className="object-cover object-right transition duration-[1500ms] ease-silk group-hover:scale-[1.03]" />}<span className="absolute inset-0 bg-linear-to-r from-white/90 via-white/65 to-white/10 md:via-white/40 md:to-transparent" /><span className="relative"><span className="display-md block"><T>{banners[0].title}</T></span><span className="mt-1 block"><T>{banners[0].subtitle}</T></span></span></Link>}
      <Filters total={res.total} brands={brand ? [] : nav.brands} path={path}
        categories={category ? [] : nav.categories.filter((c) => !parents.has(c.id)).map((c) => ({ name: c.name, slug: c.slug }))} />
      {res.items.length ? (
        <><h2 className="sr-only"><T>Products</T></h2><ul className="grid grid-cols-2 gap-x-3.5 gap-y-10 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-7 xl:gap-y-14">{res.items.map((p, i) => <li key={p.id}><ProductCard p={p} priority={i < 4} /></li>)}</ul></>
      ) : <Empty title={f.q ? `Nothing matches “${f.q}”` : "Nothing matches these filters"} body="Try removing a filter or searching for an ingredient."><Link href={path} className="btn btn-ink"><T>Clear filters</T></Link></Empty>}
      {res.pages > 1 && (
        <nav aria-label="Pages" className="mt-16 flex justify-center gap-2">
          {Array.from({ length: res.pages }, (_, i) => i + 1).map((p) => <Link key={p} href={href(p)} aria-current={p === res.page ? "page" : undefined} aria-label={`Page ${p}`} className={`grid size-11 place-items-center rounded-full text-sm font-semibold ${p === res.page ? "bg-ink text-white" : "hover:bg-ivory"}`}>{p}</Link>)}
        </nav>
      )}
      {f.page === 1 && !f.q && (guide || faq.length > 0) && (
        <section className="mt-24 grid grid-cols-[minmax(0,1fr)] gap-12 rounded-[32px] bg-ivory p-7 md:p-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
          {guide && <div><Rich text={guide} /></div>}
          {faq.length > 0 && <div><h2 className="mb-6 text-[1.6rem] tracking-tight"><T>{`Questions about ${title.toLowerCase()}`}</T></h2><Faq items={faq} /></div>}
        </section>
      )}
    </div>
  );
}
export function Crumbs({ items }: { items: [string, string][] }) {
  return (
    <>
      <nav aria-label="Breadcrumb"><ol className="flex flex-wrap gap-x-2 text-sm text-smoke">{items.map(([t, h], i) => <li key={h} className="flex gap-2">{i > 0 && <span aria-hidden>/</span>}{i === items.length - 1 ? <span aria-current="page" className="text-ink"><T>{t}</T></span> : <Link href={h} className="py-0.5 hover:text-ink"><T>{t}</T></Link>}</li>)}</ol></nav>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, h], i) => ({ "@type": "ListItem", position: i + 1, name, item: appUrl(h) })) }} />
    </>
  );
}
