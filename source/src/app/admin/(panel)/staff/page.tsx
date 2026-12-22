import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { Head, Table } from "@/components/admin/kit";
import { DeleteButton } from "@/components/admin/client";
import { StaffEditor } from "@/components/admin/Staff";
export default async function Page() {
  const me = await requireAdmin("staff.manage"), [rows, roles] = await Promise.all([db.adminUser.findMany({ include: { role: true }, orderBy: { createdAt: "asc" } }), db.role.findMany({ select: { id: true, name: true } })]);
  return <><Head title="Admin users" about="People who can sign in here."><StaffEditor roles={roles} /></Head><Table head={["Name", "Email", "Role", "Last sign-in", "Active", ""]} count={rows.length} empty="">{rows.map((a) => <tr key={a.id}><td className="font-medium">{a.name}{a.id === me.id && <span className="ml-2 text-xs text-smoke">You</span>}</td><td>{a.email}</td><td>{a.role.name}</td><td>{a.lastLoginAt ? dateTime(a.lastLoginAt) : <span className="text-smoke">Never</span>}</td><td>{a.active ? "Yes" : "No"}</td><td><div className="flex justify-end"><StaffEditor roles={roles} row={{ id: a.id, name: a.name, email: a.email, roleId: a.roleId, active: a.active }} />{a.id !== me.id && <DeleteButton url="/api/admin/staff" id={a.id} name={a.name} />}</div></td></tr>)}</Table></>;
}
