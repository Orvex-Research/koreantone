import Link from "next/link";
import { Boxes, CircleCheck, Clock, Package, ShoppingCart, Users, type LucideIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { bestSellers, lowStock, sales, totals } from "@/lib/analytics";
import { dateTime, taka } from "@/lib/format";
import { Badge, Card, Head, Table } from "@/components/admin/kit";
import { Columns } from "@/components/admin/Charts";
import { Bars } from "@/components/admin/Bars";
export default async function Page() {
  const a = await requireAdmin();
  if (!a.permissions.includes("dashboard.view")) redirect("/admin/notifications");
  const [t, s, best, low, recent] = await Promise.all([totals(), sales(30), bestSellers(30, 6), lowStock(6), a.permissions.includes("orders.view") ? db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }) : []]);
  const tiles: [string, string | number, string, LucideIcon, string][] = [["Orders", t.orders, "/admin/orders", ShoppingCart, "bg-blush text-clay-deep"], ["Pending", t.pending, "/admin/orders?status=PENDING", Clock, "bg-warn-soft text-warn"], ["Completed", t.completed, "/admin/orders?status=DELIVERED", CircleCheck, "bg-good-soft text-good"], ["Products", t.products, "/admin/products", Package, "bg-plum-soft text-plum"], ["Customers", t.customers, "/admin/customers", Users, "bg-sky-soft text-sky"], ["Low stock", (await lowStock(500)).length, "/admin/inventory?low=1", Boxes, "bg-bad-soft text-bad"]];
  return (
    <>
      <Head title={`Good to see you, ${a.name.split(" ")[0]}`}><Link href="/" target="_blank" className="btn btn-soft min-h-11">View store</Link></Head>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card className="lacquer border-0! text-white"><p className="text-white/75">Revenue received</p><p className="mt-1 font-serif text-5xl font-light tracking-tight text-gold-soft md:text-6xl">{taka(t.revenue)}</p><p className="mb-7 mt-2 text-sm text-white/75">{t.paidOrders} paid orders. A further {taka(t.due)} is due on delivery.</p><div className="rounded-2xl bg-white p-4 text-ink"><p className="mb-5 text-sm font-medium">Last 30 days</p><Columns name="Revenue" unit="taka" data={s.map((d) => ({ day: d.day, value: d.revenue }))} /></div></Card>
        <div className="grid grid-cols-2 gap-3">{tiles.map(([k, v, h, I, tone]) => <Link key={k} href={h} className="flex flex-col justify-between rounded-[22px] border border-line/80 bg-white p-5 shadow-[0_18px_44px_-34px_var(--color-clay-deep)] transition hover:-translate-y-0.5 hover:border-clay"><span className="flex items-center justify-between gap-2 text-smoke">{k}<span className={`grid size-10 shrink-0 place-items-center rounded-full ${tone}`}><I size={18} strokeWidth={1.8} /></span></span><span className="mt-5 text-3xl font-semibold tracking-tight">{v}</span></Link>)}</div>
        <Card title="Best sellers, 30 days"><Bars data={best} note={(n) => `${n} sold`} /></Card>
        <Card title="Low stock" action={<Link href="/admin/inventory?low=1" className="link text-sm">See all</Link>}>{low.length ? <ul className="divide-y divide-line">{low.map((l) => <li key={l.variantId} className="flex justify-between gap-3 py-2.5 text-sm"><span>{l.product}<span className="block text-smoke">{l.variant}</span></span><span className={l.quantity ? "text-warn" : "text-bad"}>{l.quantity ? `${l.quantity} left` : "Sold out"}</span></li>)}</ul> : <p className="py-8 text-center text-smoke">Everything is well stocked.</p>}</Card>
      </div>
      <h2 className="mb-4 mt-10 text-2xl tracking-tight">Recent orders</h2>
      <Table head={["Order", "Customer", "Placed", "Status", "Payment", "Total"]} count={recent.length} empty="Your first order will appear here.">{recent.map((o) => <tr key={o.id}><td><Link className="font-semibold underline-offset-4 hover:underline" href={`/admin/orders/${o.id}`}>{o.number}</Link></td><td>{o.customerName}</td><td>{dateTime(o.createdAt)}</td><td><Badge s={o.status} /></td><td><Badge s={o.paymentStatus} /></td><td className="tabular-nums">{taka(o.total)}</td></tr>)}</Table>
    </>
  );
}
