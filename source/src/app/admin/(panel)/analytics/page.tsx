import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { bestSellers, byBrand, byDistrict, byMethod, sales } from "@/lib/analytics";
import { METHOD_LABEL, taka } from "@/lib/format";
import { Card, Head, type Q } from "@/components/admin/kit";
import { Columns } from "@/components/admin/Charts";
import { Bars } from "@/components/admin/Bars";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin("dashboard.view"), q = await searchParams, days = [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30;
  const [s, p, b, d, m] = await Promise.all([sales(days), bestSellers(days, 10), byBrand(days), byDistrict(days), byMethod(days)]);
  const rev = s.reduce((n, x) => n + x.revenue, 0), ord = s.reduce((n, x) => n + x.orders, 0), n = (x: number) => `${x} sold`, o = (x: number) => `${x} ${x === 1 ? "order" : "orders"}`;
  return (
    <>
      <Head title="Analytics" about={`${taka(rev)} received and ${o(ord)} placed in ${days} days`}>{[7, 30, 90].map((x) => <Link key={x} href={`?days=${x}`} aria-current={x === days ? "true" : undefined} className={`btn min-h-11 ${x === days ? "btn-ink" : "btn-soft"}`}>{x} days</Link>)}</Head>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Revenue received"><Columns name="Revenue" unit="taka" data={s.map((x) => ({ day: x.day, value: x.revenue }))} /></Card><Card title="Orders placed"><Columns name="Orders" unit="count" data={s.map((x) => ({ day: x.day, value: x.orders }))} /></Card>
        <Card title="Products by sales"><Bars data={p} note={n} /></Card><Card title="Brands by sales"><Bars data={b} note={n} /></Card><Card title="Districts"><Bars data={d} note={o} /></Card><Card title="Payment methods"><Bars data={m.map((x) => ({ ...x, name: METHOD_LABEL[x.name] ?? x.name }))} note={o} /></Card>
      </div>
      <p className="mt-4 text-sm text-smoke">Sales include unpaid Cash on Delivery orders. Revenue counts only verified payments, less refunds.</p>
      {a.permissions.includes("reports.export") && <Card title="CSV reports" className="mt-5"><div className="flex flex-wrap gap-2">{[["Orders", "orders"], ["Daily sales", "sales"], ["Customers", "customers"], ["Inventory", "inventory"]].map(([t, k]) => <a key={k} href={`/api/admin/export/${k}?days=${days}`} className="btn btn-soft min-h-11">{t}</a>)}</div></Card>}
    </>
  );
}
