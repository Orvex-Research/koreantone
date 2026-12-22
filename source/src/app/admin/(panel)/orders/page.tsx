import Link from "next/link";
import type { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime, METHOD_LABEL, taka, titleCase } from "@/lib/format";
import { BulkDelete } from "@/components/admin/Control";
import { Badge, FilterBar, Head, like, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
const ST = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"], PS = ["UNPAID", "PAID", "FAILED", "REFUNDED"];
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin("orders.view"), q = await searchParams, w = q.q?.trim();
  const where: Prisma.OrderWhereInput = { ...(ST.includes(q.status ?? "") && { status: q.status as OrderStatus }), ...(PS.includes(q.payment ?? "") && { paymentStatus: q.payment as PaymentStatus }), ...(q.method && METHOD_LABEL[q.method] && { paymentMethod: q.method as PaymentMethod }), ...(w && { OR: [{ number: like(w) }, { customerName: like(w) }, { phone: like(w) }, { email: like(w) }, { trackingNumber: like(w) }, { ip: w }] }) };
  const [total, rows] = await Promise.all([db.order.count({ where }), db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER, include: { _count: { select: { items: true } } } })]);
  const del = a.permissions.includes("orders.delete");
  return (
    <>
      <Head title="Orders" about={`${total} ${total === 1 ? "order" : "orders"}`}>{a.permissions.includes("reports.export") && <a href="/api/admin/export/orders" className="btn btn-soft min-h-11">Export CSV</a>}</Head>
      <FilterBar q={q} placeholder="Order, name, phone, email or IP" selects={[{ name: "status", label: "Any status", options: ST.map((s) => [s, titleCase(s)]) }, { name: "payment", label: "Any payment", options: PS.map((s) => [s, titleCase(s)]) }, { name: "method", label: "Any method", options: Object.entries(METHOD_LABEL) }]} />
      <Table head={[...(del ? [""] : []), "Order", "Placed", "Customer", "Status", "Payment", "Items", "Total"]} count={rows.length} empty="No orders match.">{rows.map((o) => <tr key={o.id}>{del && <td className="w-12"><label className="-m-2 grid size-11 cursor-pointer place-items-center"><input type="checkbox" data-pick value={o.id} aria-label={`Select ${o.number}`} className="size-4.5 accent-ink" /></label></td>}<td><Link className="font-semibold underline-offset-4 hover:underline" href={`/admin/orders/${o.id}`}>{o.number}</Link></td><td className="whitespace-nowrap">{dateTime(o.createdAt)}</td><td>{o.customerName}<span className="block text-smoke">{o.phone}</span></td><td><Badge s={o.status} /></td><td><Badge s={o.paymentStatus} /><span className="mt-1 block text-xs text-smoke">{METHOD_LABEL[o.paymentMethod]}</span></td><td>{o._count.items}</td><td className="font-medium tabular-nums">{taka(o.total)}</td></tr>)}</Table>
      {del && rows.length > 0 && <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2.5 pl-4 text-sm"><input type="checkbox" data-pick-all className="size-4.5 accent-ink" />Select all on this page</label>}{del && <BulkDelete />}
      <Pager total={total} q={q} path="/admin/orders" />
    </>
  );
}
