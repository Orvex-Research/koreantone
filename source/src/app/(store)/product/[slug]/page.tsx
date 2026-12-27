import { Fragment } from "react";
import { describe } from "@/lib/describe";
import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct } from "@/lib/catalog";
import { getZones, productLd, productMeta } from "@/lib/seo";
import { getSetting } from "@/lib/settings";
import Link from "next/link";
import { date } from "@/lib/format";
import { Crumbs } from "@/components/store/ShopView";
import { BuyBox } from "@/components/store/BuyBox";
import { JsonLd } from "@/components/store/JsonLd";
import { TrackView } from "@/components/store/MetaPixel";
import { ProductMedia, ReviewForm, Description } from "@/components/store/ProductParts";
import { Stars } from "@/components/ui";
import { Related } from "@/components/store/Related";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  const m = productMeta(p, await getSetting("seo"));
  return { ...m, alternates: { canonical: `/product/${p.slug}` }, openGraph: { ...m, images: p.images.map((i) => ({ url: i.url, alt: i.alt })).slice(0, 1) }, other: { "product:price:amount": String(p.now), "product:price:currency": "BDT" } };
}
export default async function Page({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const cat = p.categories.find((c) => c.kind === "CATEGORY"), inStock = p.variants.some((v) => v.stock > 0);
  const [seo, zones, labels, opinions] = await Promise.all([getSetting("seo"), getZones(), getSetting("labels"), getSetting("reviews")]);
  const spots = [{ title: p.tagline || p.name, text: p.benefits[0] ?? "" }, ...p.ingredients.slice(0, 1).map((i) => ({ title: i.name, text: i.description })), { title: "How to use", text: p.howToUse }].filter((s) => s.text);
  const about = describe(p.description, p.name), good = [...p.benefits, ...about.benefits.filter((b) => !p.benefits.some((x) => x.trim().toLowerCase() === b.trim().toLowerCase()))], extra = about.facts.filter((f) => !/^(size|skin type)$/i.test(f.label));
  const counts = [5, 4, 3, 2, 1].map((n) => [n, p.reviewList.filter((r) => r.rating === n).length] as const);
  return (
    <div>
      <TrackView event="ViewContent" data={{ content_ids: p.variants.map((v) => v.sku), content_name: p.name, content_type: "product", currency: "BDT", value: p.now }} />
      <JsonLd data={productLd(p, seo, zones)} />
      <div className="shell pt-6">
        <Crumbs items={[["Home", "/"], ["Shop", "/shop"], ...(cat ? [[cat.name, `/category/${cat.slug}`] as [string, string]] : []), [p.name, `/product/${p.slug}`]]} />
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
          <ProductMedia images={p.images} model={(await getSetting("display")).view360 && p.model.shape !== "none" ? p.model : null} video={p.videoUrl} spots={spots} />
          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-smoke"><Link href={`/brand/${p.brandSlug}`} className="hover:text-ink hover:underline">{p.brand}</Link></p><h1 className="mt-2 text-[clamp(2.1rem,3.6vw,3.4rem)] font-light leading-[1.05] tracking-[-0.035em]">{p.name}</h1>
            {p.reviews > 0 && <a href="#reviews" className="mt-4 flex w-fit items-center gap-2 text-sm text-smoke"><Stars value={p.rating} /><T v={{ rating: p.rating, n: p.reviews }}>{"{rating} from {n} reviews"}</T></a>}
            <div className="mt-6"><BuyBox p={p} /></div>
            <Description tagline={p.tagline} about={about} />
            <div className="mt-9 divide-y divide-line border-y border-line">
              {([["Benefits", good.length ? <ul key="b" className="space-y-2">{good.map((b) => <li key={b} className="flex gap-3"><span className="mt-2.5 h-px w-4 shrink-0 bg-clay" /><T>{b}</T></li>)}</ul> : null], ["How to use", about.steps.length > 1 ? <ol key="h" className="space-y-2.5">{about.steps.map((x, n) => <li key={x} className="flex gap-3"><span className="w-4 shrink-0 font-serif text-clay-deep">{n + 1}</span><T>{x}</T></li>)}</ol> : p.howToUse || about.steps[0] ? <T key="h">{p.howToUse || about.steps[0]!}</T> : null], ["Ingredients", p.ingredients.length || about.key.length || about.ingredients ? <div key="i" className="space-y-5">{about.key.length > 0 && <ul className="space-y-2">{about.key.map((k) => <li key={k.label}><span className="font-medium text-ink"><T>{k.label}</T></span>{k.value && <>: <T>{k.value}</T></>}</li>)}</ul>}{p.ingredients.length > 0 && <dl className="space-y-3.5">{p.ingredients.map((i) => <div key={i.name}><dt className="font-medium text-ink"><Link href={`/ingredient/${i.slug}`} className="underline decoration-line underline-offset-4 hover:decoration-current">{i.name}</Link> <span lang="ko" className="text-sm text-clay-deep">{i.korean}</span></dt><dd><T>{i.description}</T></dd></div>)}</dl>}{about.ingredients && <div><p className="font-medium text-ink"><T>Full ingredients</T></p><p className="mt-1.5 text-sm">{about.ingredients}</p></div>}</div> : null], ["Questions", about.faq.length ? <dl key="q" className="space-y-3.5">{about.faq.map((f) => <div key={f.q}><dt className="font-medium text-ink"><T>{f.q}</T></dt><dd><T>{f.a}</T></dd></div>)}</dl> : null], ["Details", <dl key="d" className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-2"><dt><T>Skin type</T></dt><dd className="text-ink">{p.skinTypes.length ? p.skinTypes.map((s, i) => <span key={s}>{i > 0 && ", "}<T>{s}</T></span>) : <T>{"All"}</T>}</dd><dt><T>Size</T></dt><dd className="text-ink">{p.variants.map((v) => v.name).join(", ")}</dd><dt><T>Availability</T></dt><dd className="text-ink">{inStock ? <T>{"In stock"}</T> : <T>{"Sold out"}</T>}</dd><dt><T>SKU</T></dt><dd className="text-ink">{p.variants[0]?.sku}</dd>{extra.map((f) => <Fragment key={f.label}><dt><T>{f.label}</T></dt><dd className="text-ink"><T>{f.value}</T></dd></Fragment>)}</dl>]] as const).filter(([, b]) => b).map(([t, b], i) => (
                <details key={t} open={i === 0} className="group py-4.5"><summary className="flex list-none items-center justify-between font-serif text-lg [&::-webkit-details-marker]:hidden"><T>{t}</T><span aria-hidden className="relative size-3.5 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current after:transition-transform after:duration-300 group-open:after:scale-y-0" /></summary><div className="pt-4 leading-relaxed text-smoke">{b}</div></details>
              ))}
            </div>
          </div>
        </div>
      </div>
      <section id="reviews" className="shell scroll-mt-24 py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
          <div>
            <h2 className="display-md"><T>{labels.reviews}</T></h2>
            {p.reviews > 0 && <><p className="mt-5 flex items-center gap-4"><span className="font-serif text-6xl font-light tracking-tight">{p.rating}</span><span><Stars value={p.rating} size={18} /><span className="mt-1 block text-sm text-smoke"><T v={{ n: p.reviews }}>{"{n} reviews"}</T></span></span></p>
              <ul className="mt-6 max-w-xs space-y-2.5">{counts.map(([n, c]) => <li key={n} className="flex items-center gap-3 text-sm tabular-nums"><span className="w-3">{n}</span><span className="h-1 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-clay" style={{ width: `${(c / p.reviewList.length) * 100}%` }} /></span><span className="w-5 text-right text-smoke">{c}</span></li>)}</ul></>}
            <ReviewForm productId={p.id} slug={p.slug} guest={!!opinions.guest} />
          </div>
          {p.reviewList.length ? <ul className="divide-y divide-line">{p.reviewList.map((r) => <li key={r.id} className="py-7 first:pt-0"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Stars value={r.rating} />{r.verified && <span className="rounded-full bg-good-soft px-2.5 py-0.5 text-xs font-medium text-good"><T>Verified purchase</T></span>}{r.isDemo && <span className="rounded-full bg-ivory px-2.5 py-0.5 text-xs text-smoke"><T>Sample</T></span>}</div>{r.title && <p className="mt-3 font-serif text-xl tracking-tight">{r.title}</p>}<p className="mt-2 max-w-2xl whitespace-pre-line leading-relaxed text-smoke">{r.body}</p><p className="mt-3 text-sm">{r.authorName}, <span className="text-smoke">{date(r.createdAt)}</span></p></li>)}</ul>
            : <p className="self-center text-lg text-smoke"><T>{"No reviews yet. If you’ve tried it, yours could be the first."}</T></p>}
        </div>
      </section>
      <Related key={p.id} id={p.id} category={cat?.slug} title={labels.related} />
    </div>
  );
}
