import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cached } from "@/lib/cache";
import { db } from "@/lib/db";
import { clip } from "@/lib/seo";
import { listRobots, ShopView, type Query } from "@/components/store/ShopView";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const find = cached("brand-page", (slug: string) => db.brand.findFirst({ where: { slug, active: true } }));
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const b = await find((await params).slug), path = `/brand/${b?.slug}`; if (!b) return {};
  return { title: `${b.name} Products in Bangladesh`, description: clip(`${b.description} Shop ${b.name} online with delivery across Bangladesh.`), ...listRobots(await searchParams, path), openGraph: { title: b.name, description: b.description, images: b.logo ? [b.logo] : undefined } };
}
export default async function Page({ params, searchParams }: Props) {
  const b = await find((await params).slug); if (!b) notFound();
  return <ShopView query={await searchParams} brand={b.slug} title={b.name} intro={b.description} path={`/brand/${b.slug}`} crumbs={[["Home", "/"], ["Shop", "/shop"], [b.name, `/brand/${b.slug}`]]} />;
}
