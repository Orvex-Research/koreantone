import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { Card, Head } from "@/components/admin/kit";
import { DeleteButton } from "@/components/admin/client";
import { RoleEditor } from "@/components/admin/Staff";
export default async function Page() {
  await requireAdmin("staff.manage"); const rows = await db.role.findMany({ include: { permissions: true, _count: { select: { admins: true } } }, orderBy: { name: "asc" } });
  return <><Head title="Roles & permissions" about="Checked on the server for every page and action."><RoleEditor /></Head><div className="grid grid-cols-1 gap-5 lg:grid-cols-2">{rows.map((r) => <Card key={r.id} title={r.name} action={r.system ? <span className="text-sm text-smoke">Fixed</span> : <span className="flex"><RoleEditor row={{ id: r.id, name: r.name, description: r.description, permissions: r.permissions.map((p) => p.key) }} /><DeleteButton url="/api/admin/roles" id={r.id} name={r.name} /></span>}><p className="text-smoke">{r.description}</p><p className="mt-1 text-sm">{r._count.admins} {r._count.admins === 1 ? "person" : "people"}</p><ul className="mt-4 space-y-1 text-sm">{r.permissions.map((p) => <li key={p.key}>{PERMISSIONS[p.key as keyof typeof PERMISSIONS] ?? p.label}</li>)}</ul></Card>)}</div></>;
}
