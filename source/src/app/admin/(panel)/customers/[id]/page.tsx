import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rpc } from "@/lib/sb";
import { date, dateTime, taka } from "@/lib/format";
import { deviceName } from "@/lib/net";
import { Badge, Card, Head, Table } from "@/components/admin/kit";
import { ActionButton } from "@/components/admin/client";
import { BlockButton, CustomerForm, RemoveButton } from "@/components/admin/Control";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin("customers.view"), id = (await params).id, can = a.permissions.includes("customers.manage");
  const u = await db.user.findUnique({ where: { id }, include: { orders: { orderBy: { createdAt: "desc" } }, addresses: true, _count: { select: { reviews: true, wishlist: true } } } });
  if (!u) notFound();
  const [sessions, seen, blocks] = await Promise.all([rpc<{ id: string; ip: string; agent: string; seenAt: string }[]>("kt_devices", { who: id }), db.signIn.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 20 }), db.block.findMany({ where: { value: { in: [u.email, u.phone ?? ""] } } })]);
  const url = `/api/admin/customers/${u.id}`;
  return (
    <>
      <Head title={u.name} about={`Customer since ${date(u.createdAt)}`}>{can && <>
        <ActionButton url={url} body={{ reset: true }} done="Reset link sent" confirm={`Email a password reset link to ${u.email}?`}>Send password reset</ActionButton>
        <ActionButton url={url} body={{ disabled: !u.disabled }} done={u.disabled ? "Account enabled" : "Account disabled"} confirm={u.disabled ? undefined : "Disable this account and sign the customer out?"}>{u.disabled ? "Enable account" : "Disable account"}</ActionButton>
        <RemoveButton url={url} name={`the account of ${u.name}`} back="/admin/customers">Delete account</RemoveButton></>}</Head>
      <div className="mb-6 grid gap-5 md:grid-cols-3">
        <Card title="Contact"><p className="break-all">{u.email}</p><p>{u.phone}</p>{can && <div className="mt-4 flex flex-wrap gap-2">{blocks.length ? blocks.map((b) => <ActionButton key={b.id} url="/api/admin/security" method="DELETE" body={{ id: b.id }} done="Unblocked" className="btn btn-soft min-h-10 px-4">Unblock {b.kind.toLowerCase()}</ActionButton>) : <><BlockButton kind="EMAIL" value={u.email} />{u.phone && <BlockButton kind="PHONE" value={u.phone} />}</>}</div>}</Card>
        <Card title="Activity"><p>{u.orders.length} orders, {taka(u.orders.reduce((s, o) => s + (o.paymentStatus === "PAID" ? o.total : 0), 0))} paid</p><p>{u._count.reviews} reviews, {u._count.wishlist} saved products</p></Card>
        <Card title="Addresses">{u.addresses.length ? u.addresses.map((x) => <p key={x.id} className="mb-2 text-sm">{x.label}: {x.line1}, {x.city}, {x.district}</p>) : <p className="text-smoke">None saved</p>}</Card>
      </div>
      {can && <Card title="Details" className="mb-6"><CustomerForm u={{ id: u.id, name: u.name, email: u.email, phone: u.phone ?? "", staffNote: u.staffNote }} /></Card>}
      <div className="mb-8 grid items-start gap-5 xl:grid-cols-2">
        <Card title="Signed in now" action={can && sessions.length > 1 ? <ActionButton url={url} body={{ signOut: "all" }} done="Signed out everywhere" className="btn btn-soft min-h-10 px-4">Sign out everywhere</ActionButton> : undefined}>{sessions.length ? <ul className="divide-y divide-line">{sessions.map((s) => <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm"><span className="font-medium">{deviceName(s.agent)}</span><span className="text-smoke">{s.ip ?? "IP not recorded"}</span><span className="text-smoke">Last seen {dateTime(s.seenAt)}</span>{can && <ActionButton url={url} body={{ signOut: s.id }} done="Signed out" className="btn btn-soft ml-auto min-h-10 px-4">Sign out</ActionButton>}</li>)}</ul> : <p className="text-smoke">Not signed in on any device.</p>}</Card>
        <Card title="Sign-in history">{seen.length ? <ul className="divide-y divide-line">{seen.map((s) => <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm"><span>{dateTime(s.createdAt)}</span><span className="text-smoke">{deviceName(s.agent)}</span><span className="text-smoke">{s.ip}</span>{s.result === "FAILED" && <span className="text-bad">Wrong password</span>}{can && s.ip !== "local" && <span className="ml-auto"><BlockButton small kind="IP" value={s.ip} /></span>}</li>)}</ul> : <p className="text-smoke">Nothing recorded yet.</p>}</Card>
      </div>
      <Table head={["Order", "Date", "Status", "Payment", "Total"]} count={u.orders.length} empty="No orders yet.">{u.orders.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-semibold">{o.number}</Link></td><td>{date(o.createdAt)}</td><td><Badge s={o.status} /></td><td><Badge s={o.paymentStatus} /></td><td className="tabular-nums">{taka(o.total)}</td></tr>)}</Table>
    </>
  );
}
