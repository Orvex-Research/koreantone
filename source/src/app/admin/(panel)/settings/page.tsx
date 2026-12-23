import { requireAdmin } from "@/lib/auth";
import { getSettingFresh } from "@/lib/settings";
import type { Field } from "@/lib/fields";
import { db } from "@/lib/db";
import { DemoButton } from "@/components/admin/Control";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
const T = (key: string, label: string, x: Partial<Field> = {}): Field => ({ key, label, kind: "text", ...x });
const site: Field[] = [T("name", "Store name", { required: true }), T("tagline", "Tagline"), T("announcement", "Announcement bar", { help: "Empty hides the bar", kind: "textarea" }), T("email", "Contact email"), T("phone", "Phone"), T("address", "Address", { kind: "textarea" }), T("instagram", "Instagram link"), T("facebook", "Facebook link"), T("youtube", "YouTube link"), T("whatsapp", "WhatsApp link", { help: "https://wa.me/8801…" }), T("orderEmail", "Send order alerts to", { help: "Staff email for new orders" }), { key: "lowStockEmail", label: "Email low-stock alerts", kind: "bool" }, T("aboutTitle", "About page headline", { kind: "textarea" }), T("aboutBody", "About page text", { kind: "rich" }), { key: "maintenance", label: "Maintenance mode", help: "Hides the store. Admin still works", kind: "bool" }, T("maintenanceMessage", "Maintenance message", { kind: "textarea" })];
const pol: Field[] = [T("shipping", "Delivery", { kind: "rich" }), T("returns", "Returns and refunds", { kind: "rich" }), T("privacy", "Privacy", { kind: "rich" }), T("terms", "Terms", { kind: "rich" })];
export default async function Page() {
  await requireAdmin("settings.manage"); const [s, p, demo] = await Promise.all([getSettingFresh("site"), getSettingFresh("policies"), Promise.all([db.product.count({ where: { isDemo: true } }), db.review.count({ where: { isDemo: true } }), db.order.count({ where: { isDemo: true } })])]);
  return <><Head title="Website settings" /><div className="space-y-5"><Card title="Store"><SettingsForm group="site" fields={site} value={s} /></Card><Card title="Demo content"><p className="mb-4 max-w-2xl text-sm text-smoke">{demo[0]} demo products, {demo[1]} sample reviews and {demo[2]} demo orders are in the store. Delete them once your own products are ready. Photos that came with the site are under Media library.</p><DemoButton left={demo[0] + demo[1] + demo[2]} /></Card><Card title="Policies"><SettingsForm group="policies" fields={pol} value={p} /></Card></div></>;
}
