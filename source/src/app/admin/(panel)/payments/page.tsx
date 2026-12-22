import { requireAdmin } from "@/lib/auth";
import { getSettingFresh } from "@/lib/settings";
import { db } from "@/lib/db";
import { Charges } from "@/components/admin/Charges";
import type { Field } from "@/lib/fields";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
import { Connections } from "@/components/admin/Connections";
const fields: Field[] = [{ key: "COD", label: "Cash on Delivery", kind: "bool" }, { key: "BKASH", label: "bKash", kind: "bool" }, { key: "NAGAD", label: "Nagad", kind: "bool" }, { key: "SSLCOMMERZ", label: "SSLCommerz", kind: "bool" }, { key: "codLimit", label: "Cash on Delivery limit (৳)", help: "0 removes the limit", kind: "number", required: true }, { key: "holdMinutes", label: "Hold stock for unpaid orders (minutes)", kind: "number", min: 10, required: true }, { key: "codNote", label: "Cash on Delivery note", kind: "textarea" }];
export default async function Page() {
  await requireAdmin("settings.manage"); const words = await getSettingFresh("labels"), [v, zones] = await Promise.all([getSettingFresh("payments"), db.shippingZone!.findMany({ where: { active: true }, orderBy: { sort: "asc" } })]), off = !v.COD && !v.BKASH && !v.NAGAD && !v.SSLCOMMERZ;
  return <><Head title="Payment settings" about="How customers pay, and what delivery costs." />{off && <p role="alert" className="mb-5 rounded-2xl bg-bad-soft px-5 py-4 text-bad"><strong>Nobody can order right now.</strong> Every payment method is off. Turn on Cash on Delivery and save.</p>}<div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2"><div className="space-y-5"><Card title="Delivery charge and time"><Charges key={zones.map((z) => `${z.charge}-${z.freeOver}-${z.eta}`).join() + words.deliveryTime} zones={zones as never} sentence={words.deliveryTime} /></Card><Card title="Payment methods"><SettingsForm group="payments" fields={fields} value={v} /></Card></div><Card title="Online payment, email and alerts"><Connections /></Card></div></>;
}
