import { T } from "@/components/I18n";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { date, taka, titleCase } from "@/lib/format";
import { Empty } from "@/components/ui";
export default async function Page() {
  const u = await requireUser(), orders = await db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { items: true }, take: 100 });
  if (!orders.length) return <Empty title="No orders yet" body="When you order, you can follow it here."><Link href="/shop" className="btn btn-ink"><T>Browse the shop</T></Link></Empty>;
  return <ul className="divide-y divide-line border-y border-line">{orders.map((o) => <li key={o.id}><Link href={`/account/orders/${o.number}`} className="grid grid-cols-2 items-center gap-x-6 gap-y-1 py-5 transition hover:bg-ivory/60 sm:grid-cols-[1fr_1.6fr_auto_auto] sm:px-3"><span><span className="block font-semibold">{o.number}</span><span className="text-sm text-smoke">{date(o.createdAt)}</span></span><span className="order-last col-span-2 truncate text-smoke sm:order-none sm:col-span-1">{o.items.map((i) => i.name).join(", ")}</span><span className="justify-self-end rounded-full bg-blush px-3 py-1 text-sm">{titleCase(o.status)}</span><span className="font-semibold tabular-nums sm:text-right">{taka(o.total)}</span></Link></li>)}</ul>;
}
