import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cached } from "@/lib/cache";
import { db } from "@/lib/db";
import { clip } from "@/lib/seo";
import { listRobots, ShopView, type Query } from "@/components/store/ShopView";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const find = cached("ingredient-page", (slug: string) => db.ingredient.findFirst({ where: { slug } }));
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const x = await find((await params).slug), path = `/ingredient/${x?.slug}`; if (!x) return {};
  return { title: `${x.name} Skincare in Bangladesh`, description: clip(`${x.description} See every ${x.name.toLowerCase()} product we carry, with prices in taka.`), ...listRobots(await searchParams, path), openGraph: { title: x.name, description: x.description, images: x.image ? [x.image] : undefined } };
}
export default async function Page({ params, searchParams }: Props) {
  const x = await find((await params).slug); if (!x) notFound();
  return <ShopView query={await searchParams} ingredient={x.slug} title={x.name} intro={x.description} path={`/ingredient/${x.slug}`} crumbs={[["Home", "/"], ["Shop", "/shop"], [x.name, `/ingredient/${x.slug}`]]} />;
}
