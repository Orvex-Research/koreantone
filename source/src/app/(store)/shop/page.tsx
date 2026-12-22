import type { Metadata } from "next";
import { getSetting } from "@/lib/settings";
import { listRobots, ShopView, type Query } from "@/components/store/ShopView";
type Props = { searchParams: Promise<Query> };
export const generateMetadata = async ({ searchParams }: Props): Promise<Metadata> => ({ title: "Shop Korean Skincare & Makeup", description: "Browse every Korean serum, toner, cream, sunscreen, mask and makeup piece we carry, with prices in taka and delivery across Bangladesh.", ...listRobots(await searchParams, "/shop") });
export default async function Page({ searchParams }: Props) {
  const query = await searchParams, c = await getSetting("content");
  return <ShopView query={query} title={query.q ? "Search results" : c.shopTitle} intro={query.q ? undefined : c.shopIntro} path="/shop" crumbs={[["Home", "/"], ["Shop", "/shop"]]} />;
}
