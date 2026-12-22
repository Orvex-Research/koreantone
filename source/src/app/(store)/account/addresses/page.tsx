import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Addresses } from "@/components/store/Account";
export default async function Page() { const u = await requireUser(); return <Addresses items={await db.address.findMany({ where: { userId: u.id }, orderBy: [{ isDefault: "desc" }, { label: "asc" }] })} />; }
