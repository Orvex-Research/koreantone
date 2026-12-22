import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettingFresh } from "@/lib/settings";
import { LINKS, type Field } from "@/lib/fields";
import { Charges } from "@/components/admin/Charges";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
const rules: Field[] = [
  { key: "guest", label: "Order without an account", help: "Off means shoppers must sign in or sign up first", kind: "bool" }, { key: "emailRequired", label: "Email is required", help: "Off lets people order with only a phone number", kind: "bool" },
  { key: "phoneTracking", label: "Track with phone number only", help: "Shows status and courier link, never names or addresses", kind: "bool" }, { key: "device", label: "Save device details", help: "IP, device and battery level. The checkout tells shoppers about it", kind: "bool" },
];
const place: Field[] = [{ key: "location", label: "Ask for the shopper's location", help: "They can always say no", kind: "bool" }, { key: "locationTitle", label: "Question", kind: "text", max: 160 }, { key: "locationText", label: "Explanation", kind: "text", max: 300 }];
const couriers: Field[] = [{ key: "couriers", label: "Couriers", help: "Write {number} where the tracking number goes, and {phone} for the customer's phone", kind: "pairs", pair: { ...LINKS, one: "courier", aLabel: "Name", bLabel: "Tracking link" }, max: 20 }];
const invoice: Field[] = [{ key: "invoiceNote", label: "Closing line", kind: "text", max: 300 }, { key: "invoiceTerms", label: "Terms", kind: "textarea", max: 600 }];
export default async function Page() {
  await requireAdmin("settings.manage"); const words = await getSettingFresh("labels"), [c, zones] = await Promise.all([getSettingFresh("checkout"), db.shippingZone.findMany({ where: { active: true }, orderBy: { sort: "asc" } })]);
  return <><Head title="Orders & checkout" about="How people order, what you learn about an order, and how they follow it." /><div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
    <div className="space-y-5"><Card title="Ordering"><SettingsForm group="checkout" fields={rules} value={c} /></Card><Card title="Location question"><SettingsForm group="checkout" fields={place} value={c} /></Card></div>
    <div className="space-y-5"><Card title="Delivery charge and time"><Charges key={zones.map((z) => `${z.charge}-${z.freeOver}-${z.eta}`).join() + words.deliveryTime} zones={zones as never} sentence={words.deliveryTime} /></Card><Card title="Courier links"><SettingsForm group="checkout" fields={couriers} value={c} /></Card><Card title="Invoice"><SettingsForm group="checkout" fields={invoice} value={c} /></Card></div></div></>;
}
