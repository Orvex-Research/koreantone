import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { getSettingFresh } from "@/lib/settings";
import type { Field } from "@/lib/fields";
import { Card, Head } from "@/components/admin/kit";
import { DeleteButton, SettingsForm } from "@/components/admin/client";
import { CampaignForm } from "@/components/admin/Control";
const popup: Field[] = [
  { key: "on", label: "Show the poster", help: "Opens by itself when someone enters the site", kind: "bool" }, { key: "where", label: "Where", kind: "select", required: true, options: [{ value: "home", label: "Homepage only" }, { value: "all", label: "Any page except checkout" }] },
  { key: "style", label: "Style", kind: "select", required: true, options: [{ value: "design", label: "Animated bottle design" }, { value: "picture", label: "My own picture" }] }, { key: "image", label: "Your own picture", help: "Shown when the style is “My own picture”. The whole picture is always visible, nothing is cut off", kind: "image" }, { key: "title", label: "Title", kind: "text", max: 120 }, { key: "code", label: "Coupon code", help: "Must also exist under Coupons", kind: "text", max: 40 }, { key: "text", label: "Text", kind: "textarea", max: 400 },
  { key: "button", label: "Button text", kind: "text", max: 40 }, { key: "href", label: "Button link", kind: "text" }, { key: "often", label: "How often", kind: "select", required: true, options: [{ value: "always", label: "Every visit" }, { value: "day", label: "Once a day" }, { value: "once", label: "Once per person" }] }, { key: "delay", label: "Wait, in seconds", kind: "number" },
  { key: "startsAt", label: "Starts", kind: "date" }, { key: "endsAt", label: "Ends", kind: "date" },
];
export default async function Page() {
  await requireAdmin("marketing.manage");
  const [p, devices, known, sent] = await Promise.all([getSettingFresh("popup"), db.pushSub.count({ where: { adminId: null, offers: true } }), db.pushSub.count({ where: { adminId: null, OR: [{ phone: { not: null } }, { userId: { not: null } }] } }), db.campaign.findMany({ orderBy: { createdAt: "desc" }, take: 20 })]);
  return (
    <>
      <Head title="Offers" about="The offer poster, and offers sent to every customer." />
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Card title="Offer poster"><SettingsForm group="popup" fields={popup} value={JSON.parse(JSON.stringify(p))} /></Card>
        <div className="space-y-5">
          <Card title="Send an offer"><p className="mb-5 text-sm text-smoke">Every visitor sees it in the shop: as a card on arrival and under the bell at the top. {devices > 0 && <>It also reaches {devices} {devices === 1 ? "phone or computer" : "phones and computers"} that said yes, {known} of them known customers.</>}</p><CampaignForm /></Card>
          <Card title="Order messages and your own alerts"><p className="mb-4 text-sm text-smoke">The ring for new orders and the messages for each step of an order are under Notifications.</p><Link href="/admin/notifications" className="btn btn-soft min-h-11">Open notifications</Link></Card>
          {sent.length > 0 && <Card title="Sent"><ul className="divide-y divide-line">{sent.map((c) => <li key={c.id} className="flex items-start gap-3 py-3 text-sm"><span className="min-w-0 flex-1"><span className="block font-medium">{c.title}</span><span className="block text-smoke">{c.body}</span><span className="block text-xs text-smoke">{dateTime(c.createdAt)}, in the shop{c.sent > 0 && `, ${c.sent} on phones and computers`}</span></span><DeleteButton url="/api/admin/push" id={c.id} name={c.title} /></li>)}</ul></Card>}
        </div>
      </div>
    </>
  );
}
