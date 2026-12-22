import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime, titleCase } from "@/lib/format";
import { FilterBar, Head, like, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  await requireAdmin("logs.view"); const q = await searchParams, where = { ...(q.admin && { adminId: q.admin }), ...(q.q && { summary: like(q.q) }) };
  const [total, rows, admins] = await Promise.all([db.activityLog.count({ where }), db.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER, include: { admin: { select: { name: true } } } }), db.adminUser.findMany({ select: { id: true, name: true } })]);
  return <><Head title="Activity logs" about="What was changed, by whom and from where." /><FilterBar q={q} placeholder="Search activity" selects={[{ name: "admin", label: "Everyone", options: admins.map((a) => [a.id, a.name]) }]} /><Table head={["When", "Who", "Action", "Details", "IP address"]} count={rows.length} empty="No activity matches.">{rows.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{dateTime(l.createdAt)}</td><td>{l.admin?.name ?? <span className="text-smoke">Unknown</span>}</td><td>{titleCase(l.action)}</td><td>{l.summary}</td><td className="text-smoke">{l.ip}</td></tr>)}</Table><Pager total={total} q={q} path="/admin/logs" /></>;
}
