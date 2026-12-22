import { T } from "@/components/I18n";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/catalog";
import { date } from "@/lib/format";
import { appUrl } from "@/lib/mail";
import { Crumbs } from "@/components/store/ShopView";
import { JsonLd } from "@/components/store/JsonLd";
import { Rich } from "@/components/store/Rich";
type Props = { params: Promise<{ slug: string }> };
const live = async (slug: string) => { const p = await getPost(slug); return p && p.publishedAt && new Date(p.publishedAt) <= new Date() ? p : null; };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const p = await live((await params).slug); return p ? { title: p.seoTitle || p.title, description: p.seoDescription || p.excerpt, alternates: { canonical: `/journal/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.excerpt, images: p.cover ? [p.cover] : undefined } } : {}; }
export default async function Page({ params }: Props) {
  const p = await live((await params).slug);
  if (!p) notFound();
  return <article className="shell pt-8"><Crumbs items={[["Home", "/"], ["Journal", "/journal"], [p.title, `/journal/${p.slug}`]]} /><JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, datePublished: p.publishedAt, dateModified: p.updatedAt, author: { "@type": "Organization", name: p.author, url: appUrl("/about") }, publisher: { "@id": appUrl("/#store") }, mainEntityOfPage: appUrl(`/journal/${p.slug}`), description: p.excerpt, image: p.cover ? new URL(p.cover, appUrl()).href : undefined }} /><h1 className="display-lg mt-8 max-w-[14em]"><T>{p.title}</T></h1><p className="mt-5 text-smoke">{p.author}, {date(p.publishedAt!)}</p>{p.cover && <div className="relative mt-10 aspect-video overflow-hidden rounded-[28px]"><Image src={p.cover} alt="" fill priority sizes="94vw" className="object-cover" /></div>}<div className="mx-auto mt-14 w-fit text-[1.1rem]"><Rich text={p.body} /></div></article>;
}
