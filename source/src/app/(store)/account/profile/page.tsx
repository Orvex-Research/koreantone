import { requireUser } from "@/lib/auth";
import { Profile } from "@/components/store/Account";
export default async function Page() { const u = await requireUser(); return <Profile name={u.name} phone={u.phone ?? ""} email={u.email} />; }
