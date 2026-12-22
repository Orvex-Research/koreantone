import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { cx, dateTime } from "@/lib/format";
import type { Field } from "@/lib/fields";
import { getSettingFresh } from "@/lib/settings";
import { DeviceAlerts, TestRing } from "@/components/admin/Control";
import { Card, Head, pageOf, Pager, PER, type Q } from "@/components/admin/kit";
import { ActionButton, SettingsForm } from "@/components/admin/client";
import { Empty } from "@/components/ui";
const ringing: Field[] = [{ key: "ring", label: "Ring for new orders", help: "In any open admin page. Click the page once after opening it, because browsers allow sound only then", kind: "bool" }, { key: "ringSeconds", label: "Ring for, in seconds", kind: "number", min: 2 }];
const invite: Field[] = [{ key: "push", label: "Notifications for customers", help: "The bell, offers and phone notifications", kind: "bool" }, { key: "ask", label: "Invite new visitors", help: "A small card asks once", kind: "bool" }, { key: "askDelay", label: "Show the card after, in seconds", kind: "number" }, { key: "askText", label: "Card text", kind: "text", max: 160 }];
const steps: Field[] = [["Confirmed", "Confirmed"], ["Processing", "Processing"], ["Shipped", "Transferred to the courier"], ["Delivered", "Delivered"], ["Cancelled", "Cancelled"], ["Refunded", "Refunded"]].flatMap(([k, n]) => [{ key: `on${k}`, label: n!, kind: "bool" }, { key: `text${k}`, label: `Message: ${n}`, kind: "text", max: 160 }] as Field[]);
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin(), can = a.permissions.includes("marketing.manage"), al = can ? await getSettingFresh("alerts") : null; const q = await searchParams, [total, rows] = await Promise.all([db.notification.count(), db.notification.findMany({ orderBy: { createdAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER })]);
  return <><Head title="Notifications" about="What just happened, and who is told about it.">{rows.some((n) => !n.readAt) && <ActionButton url="/api/admin/notifications" body={{}} done="All marked as read">Mark all as read</ActionButton>}</Head>
    <div className="mb-10 grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <div className="space-y-5"><Card title="Your alerts for new orders" action={<TestRing />}>{al && <SettingsForm group="alerts" fields={ringing} value={al} />}<div className="mt-6 border-t border-line pt-5"><p className="font-medium">On this phone or computer</p><p className="mb-4 mt-1 text-sm text-smoke">A pop-up from your phone or computer for every new order. Turn it on separately on each device.</p><DeviceAlerts /></div></Card>{al && <Card title="Customers"><SettingsForm group="alerts" fields={invite} value={al} /></Card>}</div>
      {al && <Card title="Messages for each step of an order"><p className="-mt-2 mb-5 text-sm text-smoke">The customer gets this the moment you change the order: in the shop, by email if they gave one, and on their phone once phone notifications are set up.</p><SettingsForm group="alerts" fields={steps} value={al} /></Card>}
    </div><h2 className="mb-4 text-2xl tracking-tight">Latest</h2>{rows.length ? <ul className="space-y-2.5">{rows.map((n) => <li key={n.id} className={cx("flex flex-wrap items-start gap-4 rounded-2xl border border-line p-5", n.readAt ? "bg-white" : "bg-blush")}><div className="min-w-56 flex-1"><p className="font-medium">{n.title}</p><p className="mt-1 whitespace-pre-line break-words text-sm text-smoke">{n.body}</p><p className="mt-1.5 text-xs text-smoke">{dateTime(n.createdAt)}</p></div>{n.href && <Link href={n.href} className="btn btn-soft min-h-10 bg-white px-4">Open</Link>}{!n.readAt && <ActionButton url="/api/admin/notifications" body={{ id: n.id }} done="" className="btn min-h-10 px-3">Mark read</ActionButton>}</li>)}</ul> : <Empty title="Nothing new" />}<Pager total={total} q={q} path="/admin/notifications" /></>;
}
