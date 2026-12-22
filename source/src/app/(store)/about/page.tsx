import { T } from "@/components/I18n";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getNav } from "@/lib/catalog";
import { getSetting } from "@/lib/settings";
import { clip } from "@/lib/seo";
import { Reveal } from "@/components/home/anim";
import { Rich } from "@/components/store/Rich";
export const generateMetadata = async (): Promise<Metadata> => { const s = await getSetting("site"); return { title: `About ${s.name}`, description: clip(s.aboutBody || s.tagline), alternates: { canonical: "/about" } }; };
export default async function Page() {
  const [s, c, nav] = await Promise.all([getSetting("site"), getSetting("content"), getNav()]);
  return (
    <div className="shell pt-14 md:pt-20">
      <Reveal as="h1" text={s.aboutTitle} className="display-xl" />
      {c.aboutImage && <div className="relative mt-12 aspect-4/5 overflow-hidden rounded-[32px] sm:aspect-video md:mt-16"><Image src={c.aboutImage} alt={`${s.name} products`} fill priority sizes="94vw" className="object-cover" /></div>}
      <div className="mt-16 grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-20"><h2 className="display-md"><T>{c.aboutHeading}</T></h2><div className="text-lg"><Rich text={s.aboutBody} /><Link href="/shop" className="btn btn-ink mt-6"><T>{c.aboutButton || "Browse the shop"}</T></Link></div></div>
      <section className="mt-24"><h2 className="display-md mb-8"><T>{c.brandsHeading}</T></h2><ul className="divide-y divide-line border-y border-line">{nav.brands.map((b) => <li key={b.id}><Link href={`/brand/${b.slug}`} className="block py-5 font-serif text-3xl font-light tracking-tight transition-all duration-500 ease-silk hover:pl-5 hover:text-clay-deep md:text-5xl">{b.name}</Link></li>)}</ul></section>
    </div>
  );
}
