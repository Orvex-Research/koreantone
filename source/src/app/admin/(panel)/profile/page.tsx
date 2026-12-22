import { requireAdmin } from "@/lib/auth";
import { Card, Head } from "@/components/admin/kit";
import { AdminPassword } from "@/components/admin/AdminPassword";
export default async function Page() { const a = await requireAdmin(); return <><Head title={a.name} about={`${a.email}, ${a.role}`} /><Card title="Change password" className="max-w-md"><AdminPassword /></Card></>; }
