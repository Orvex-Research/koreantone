import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSetting, getShopName } from "@/lib/settings";
import { Rich } from "@/components/store/Rich";
const TITLES = { shipping: "Delivery", returns: "Returns and refunds", privacy: "Privacy", terms: "Terms" } as const;
type K = keyof typeof TITLES;
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; return Object.hasOwn(TITLES, slug) ? { title: TITLES[slug as K], description: `${TITLES[slug as K]} at ${await getShopName()}: how it works for orders in Bangladesh.`, alternates: { canonical: `/policies/${slug}` } } : {}; }
export default async function Page({ params }: Props) { const { slug } = await params; if (!Object.hasOwn(TITLES, slug)) notFound(); const p = await getSetting("policies"); return <div className="shell grid gap-10 pt-14 md:grid-cols-[1fr_1.5fr] md:gap-20"><h1 className="display-lg"><T>{TITLES[slug as K]}</T></h1><div className="text-lg md:pt-3"><Rich text={p[slug as K] || "This page is being written."} /></div></div>; }
