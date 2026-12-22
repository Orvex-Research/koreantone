import Link from "next/link";
import { rpc } from "@/lib/sb";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { Card, FilterBar, Head, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
import { StockForm } from "@/components/admin/StockForm";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin("inventory.manage"), q = await searchParams;
  const [{ rows, n }, moves] = await Promise.all([
    rpc<{ rows: { id: string; pid: string; product: string; variant: string; sku: string; quantity: number; lowStock: number }[]; n: number }>("kt_inventory", { q: q.q ?? "", low: q.low ?? "", take: PER, skip: (pageOf(q) - 1) * PER }),
    db.inventoryMovement.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { variant: { include: { product: { select: { name: true } } } } } }),
  ]);
  return <><Head title="Inventory" about="Every change is recorded below.">{a.permissions.includes("reports.export") && <a href="/api/admin/export/inventory" className="btn btn-soft min-h-11">Export CSV</a>}</Head>
    <FilterBar q={q} placeholder="Product or SKU" selects={[{ name: "low", label: "All stock levels", options: [["1", "Low stock"], ["0", "Sold out"]] }]} />
    <Table head={["Product", "SKU", "In stock", "Adjust by", "Low-stock level", ""]} count={rows.length} empty="Nothing matches.">{rows.map((r) => <StockForm key={`${r.id}-${r.quantity}-${r.lowStock}`} id={r.id} quantity={r.quantity} lowStock={r.lowStock}><td><Link href={`/admin/products/${r.pid}`} className="font-medium">{r.product}</Link><span className="block text-smoke">{r.variant}</span></td><td className="whitespace-nowrap">{r.sku}</td></StockForm>)}</Table>
    <Pager total={Number(n)} q={q} path="/admin/inventory" />
    <Card title="Latest movements" className="mt-6"><ul className="divide-y divide-line text-sm">{moves.map((m) => <li key={m.id} className="flex flex-wrap gap-x-4 py-2.5"><span className="w-12 font-semibold tabular-nums">{m.change > 0 ? `+${m.change}` : m.change}</span><span className="flex-1">{m.variant.product.name}, {m.variant.name}<span className="block text-smoke">{m.reason}</span></span><span className="text-smoke">{dateTime(m.createdAt)}</span></li>)}</ul></Card></>;
}
