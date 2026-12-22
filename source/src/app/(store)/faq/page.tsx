import { T } from "@/components/I18n";
import type { Metadata } from "next";
import Link from "next/link";
import { getSetting } from "@/lib/settings";
import { Faq } from "@/components/store/Faq";
import { Crumbs } from "@/components/store/ShopView";
import { Empty } from "@/components/ui";
export async function generateMetadata(): Promise<Metadata> { const [c, s] = await Promise.all([getSetting("content"), getSetting("site")]); return { title: c.faqTitle, description: `Delivery, payment, returns and skincare questions, answered by ${s.name}.`, alternates: { canonical: "/faq" } }; }
export default async function Page() {
  const c = await getSetting("content");
  return <div className="shell pt-8"><Crumbs items={[["Home", "/"], [c.faqTitle, "/faq"]]} /><div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20"><h1 className="display-lg"><T>{c.faqTitle}</T></h1><div>{c.faq.length ? <Faq items={c.faq} /> : <Empty title="No questions yet" body="Write to us and we’ll answer." />}<Link href="/contact" className="btn btn-line mt-8"><T>Ask something else</T></Link></div></div></div>;
}
