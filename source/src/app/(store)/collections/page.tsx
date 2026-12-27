import { T } from "@/components/I18n";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getNav, searchProducts } from "@/lib/catalog";
import { Crumbs } from "@/components/store/ShopView";
import { getSetting, getShopName } from "@/lib/settings";
import { Empty } from "@/components/ui";
export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getSetting("content")).collectionsTitle, description: `Korean skincare and makeup edits chosen by ${await getShopName()}, from best sellers to new arrivals.`, alternates: { canonical: "/collections" } });
export default async function Page() {
  const { categories } = await getNav(), { collectionsTitle } = await getSetting("content");
  const cols = await Promise.all(categories.filter((c) => c.kind === "COLLECTION").map(async (c) => ({ ...c, r: await searchProducts({ category: c.slug }, 3) })));
  return (
    <div className="shell pt-8">
      <Crumbs items={[["Home", "/"], ["Collections", "/collections"]]} /><h1 className="display-lg mb-14 mt-6"><T>{collectionsTitle}</T></h1>
      {!cols.length && <Empty title="No collections yet"><Link className="btn btn-ink" href="/shop"><T>Browse the shop</T></Link></Empty>}
      <div className="space-y-20 md:space-y-28">
        {cols.map((c) => (
          <section key={c.id} className="grid items-end gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
            <div className="lg:pb-6"><h2 className="display-md"><Link href={`/category/${c.slug}`}><T>{c.name}</T></Link></h2><p className="mt-4 max-w-sm text-lg leading-relaxed text-smoke"><T>{c.description}</T></p><Link href={`/category/${c.slug}`} className="btn btn-line mt-7"><T>See all</T> {c.r.total}</Link></div>
            <Link href={`/category/${c.slug}`} aria-label={c.name} className="group grid grid-cols-3 gap-3 md:gap-5">{c.r.items.map((p, i) => <span key={p.id} className={`relative aspect-3/4 overflow-hidden rounded-[22px] bg-ivory ${i === 1 ? "translate-y-6" : ""}`}>{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="(min-width: 1024px) 20vw, 31vw" className="object-cover transition duration-[1200ms] ease-silk group-hover:scale-105" />}</span>)}</Link>
          </section>
        ))}
      </div>
    </div>
  );
}
