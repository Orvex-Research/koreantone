import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getNav } from "@/lib/catalog";
import { categoryMeta } from "@/lib/seo";
import { getSetting } from "@/lib/settings";
import type { Qa } from "@/lib/content";
import { listRobots, ShopView, type Query } from "@/components/store/ShopView";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const find = async (slug: string) => { const { categories } = await getNav(), c = categories.find((x) => x.slug === slug); return c && { ...c, parent: categories.find((x) => x.id === c.parentId) }; };
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const c = await find((await params).slug);
  if (!c) return {};
  const m = categoryMeta(c, await getSetting("seo"));
  return { ...m, ...listRobots(await searchParams, `/category/${c.slug}`), openGraph: { ...m, images: c.image ? [c.image] : undefined } };
}
export default async function Page({ params, searchParams }: Props) {
  const c = await find((await params).slug);
  if (!c) notFound();
  return <ShopView query={await searchParams} category={c.slug} title={c.name} intro={c.description} guide={c.guide} faq={c.faq as unknown as Qa[]} path={`/category/${c.slug}`} crumbs={[["Home", "/"], c.kind === "COLLECTION" ? ["Collections", "/collections"] : ["Shop", "/shop"], ...(c.parent ? [[c.parent.name, `/category/${c.parent.slug}`] as [string, string]] : []), [c.name, `/category/${c.slug}`]]} />;
}
