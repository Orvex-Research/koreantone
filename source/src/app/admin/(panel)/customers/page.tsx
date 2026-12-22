import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rpc } from "@/lib/sb";
import { date, dateTime, taka } from "@/lib/format";
import { FilterBar, Head, like, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin("customers.view"), q = await searchParams, where = q.q ? { OR: [{ name: like(q.q) }, { email: like(q.q) }, { phone: like(q.q) }] } : {};
  const [total, rows] = await Promise.all([db.user.count({ where }), db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER, include: { orders: { select: { total: true, paymentStatus: true } } } })]);
  const seen = await rpc<Record<string, { ip: string; seenAt: string }>>("kt_seen", { ids: rows.map((u) => u.id) });
  return <><Head title="Customers" about={`${total} registered`}><Link href="/admin/security" className="btn btn-soft min-h-11">Sign-ins and blocking</Link>{a.permissions.includes("reports.export") && <a href="/api/admin/export/customers" className="btn btn-soft min-h-11">Export CSV</a>}</Head><FilterBar q={q} placeholder="Name, email or phone" /><Table head={["Name", "Email", "Phone", "Joined", "Orders", "Spent", "Last seen"]} count={rows.length} empty="No customers match.">{rows.map((u) => <tr key={u.id}><td><Link href={`/admin/customers/${u.id}`} className="font-medium underline-offset-4 hover:underline">{u.name}</Link>{u.disabled && <span className="ml-2 text-xs text-bad">Disabled</span>}</td><td>{u.email}</td><td>{u.phone ?? <span className="text-smoke">None</span>}</td><td>{date(u.createdAt)}</td><td>{u.orders.length}</td><td className="tabular-nums">{taka(u.orders.reduce((s, o) => s + (o.paymentStatus === "PAID" ? o.total : 0), 0))}</td><td className="whitespace-nowrap">{seen[u.id] ? <>{dateTime(seen[u.id]!.seenAt)}<span className="block text-smoke">{seen[u.id]!.ip}</span></> : <span className="text-smoke">Not signed in</span>}</td></tr>)}</Table><Pager total={total} q={q} path="/admin/customers" /></>;
}
