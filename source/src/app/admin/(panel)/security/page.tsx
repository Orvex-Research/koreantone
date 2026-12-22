import Link from "next/link";
import { headers } from "next/headers";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rpc } from "@/lib/sb";
import { dateTime } from "@/lib/format";
import { deviceName, ipOf } from "@/lib/net";
import { Badge, Card, FilterBar, Head, like, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
import { ActionButton } from "@/components/admin/client";
import { BlockButton, BlockForm } from "@/components/admin/Control";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin("customers.view"), q = await searchParams, can = a.permissions.includes("customers.manage"), staff = a.permissions.includes("staff.manage"), now = new Date();
  const where: Prisma.SignInWhereInput = { ...(!staff && { kind: "CUSTOMER" }), ...(["PASSWORD", "REGISTER", "FAILED"].includes(q.result ?? "") && { result: q.result }), ...(staff && ["CUSTOMER", "ADMIN"].includes(q.kind ?? "") && { kind: q.kind }), ...(q.q && { OR: [{ email: like(q.q) }, { ip: like(q.q) }] }) };
  const [total, rows, blocks, live, team, me] = await Promise.all([db.signIn.count({ where }), db.signIn.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER }), db.block.findMany({ orderBy: { createdAt: "desc" }, take: 200 }), rpc<number>("kt_active"), staff ? rpc<{ id: string; ip: string; agent: string; seenAt: string; admin: { name: string } }[]>("kt_devices") : [], headers()]);
  const blocked = new Set(blocks.map((b) => b.value)), mine = ipOf(me);
  return (
    <>
      <Head title="Security" about={`${live} ${live === 1 ? "customer" : "customers"} active in the last hour. Your own IP is ${mine}.`} />
      <div className="mb-8 space-y-5">
        {can && <Card title="Block someone"><BlockForm /></Card>}
        <Card title="Blocked">{blocks.length ? <ul className="divide-y divide-line">{blocks.map((b) => <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm"><span className="font-semibold">{b.value}</span><span className="text-smoke">{b.reason || "No reason given"}</span><span className="text-smoke">{b.expiresAt ? (b.expiresAt < now ? "Ended" : `Until ${dateTime(b.expiresAt)}`) : "Until you unblock"}</span>{can && <span className="ml-auto"><ActionButton url="/api/admin/security" method="DELETE" body={{ id: b.id }} done="Unblocked" className="btn btn-soft min-h-10 px-4">Unblock</ActionButton></span>}</li>)}</ul> : <p className="text-smoke">Nobody is blocked.</p>}</Card>
        {team.length > 0 && <Card title="Staff devices signed in"><ul className="divide-y divide-line">{team.map((s) => <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm"><span className="font-medium">{s.admin.name}</span><span className="text-smoke">{deviceName(s.agent)}</span><span className="text-smoke">{s.ip ?? "IP not recorded"}</span><span className="text-smoke">Last seen {dateTime(s.seenAt)}</span><span className="ml-auto"><ActionButton url="/api/admin/security" method="PATCH" body={{ session: s.id }} done="Signed out" confirm={`Sign this device of ${s.admin.name} out?`} className="btn btn-soft min-h-10 px-4">Sign out</ActionButton></span></li>)}</ul></Card>}
      </div>
      <h2 className="mb-4 text-2xl tracking-tight">Who signed in</h2>
      <FilterBar q={q} placeholder="Email or IP" selects={[{ name: "result", label: "Any result", options: [["PASSWORD", "Signed in"], ["REGISTER", "New account"], ["FAILED", "Wrong password"]] }, ...(staff ? [{ name: "kind", label: "Everyone", options: [["CUSTOMER", "Customers"], ["ADMIN", "Staff"]] as [string, string][] }] : [])]} />
      <Table head={["When", "Email", "Result", "Device", "IP", ""]} count={rows.length} empty="No sign-ins recorded yet.">{rows.map((s) => <tr key={s.id}><td className="whitespace-nowrap">{dateTime(s.createdAt)}</td><td>{s.userId && s.kind === "CUSTOMER" ? <Link className="font-medium underline-offset-4 hover:underline" href={`/admin/customers/${s.userId}`}>{s.email}</Link> : s.email}{s.kind === "ADMIN" && <span className="ml-2 text-xs text-smoke">Staff</span>}</td><td><Badge s={s.result === "FAILED" ? "FAILED" : "PAID"} label={{ PASSWORD: "Signed in", REGISTER: "New account", FAILED: "Wrong password" }[s.result]} /></td><td>{deviceName(s.agent)}</td><td className="tabular-nums">{s.ip}{s.country && <span className="ml-1.5 text-smoke">{s.country}</span>}</td><td className="text-right">{can && (blocked.has(s.ip) ? <span className="text-sm text-bad">Blocked</span> : s.ip !== "local" && s.ip !== mine && <BlockButton small kind="IP" value={s.ip} />)}</td></tr>)}</Table>
      <Pager total={total} q={q} path="/admin/security" />
    </>
  );
}
