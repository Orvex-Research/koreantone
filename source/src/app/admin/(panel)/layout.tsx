import { requireAdmin } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { db } from "@/lib/db";
import { Shell } from "@/components/admin/Shell";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  const [unread, pending, alerts] = await Promise.all([db.notification.count({ where: { readAt: null } }), db.order.count({ where: { status: "PENDING" } }), getSetting("alerts")]);
  return <Shell admin={{ name: a.name, role: a.role, permissions: a.permissions }} unread={unread} pending={a.permissions.includes("orders.view") ? pending : 0} alerts={{ ring: alerts.ring, ringSeconds: alerts.ringSeconds }}>{children}</Shell>;
}
