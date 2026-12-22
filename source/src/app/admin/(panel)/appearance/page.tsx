import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getSettingFresh } from "@/lib/settings";
import { Head } from "@/components/admin/kit";
import { Appearance } from "@/components/admin/Appearance";
export default async function Page() {
  await requireAdmin("settings.manage");
  const [b, s] = await Promise.all([getSettingFresh("brand"), getSettingFresh("site")]);
  return <><Head title="Logo & colours" about="Used across the store, this admin, e-mails, invoices and the browser tab."><Link href="/" target="_blank" className="btn btn-soft min-h-11">View store</Link></Head><Appearance value={b} name={s.name} /></>;
}
