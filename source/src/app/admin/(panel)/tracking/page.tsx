import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getSettingFresh } from "@/lib/settings";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
import { TagCheck, TagForm } from "@/components/admin/Tags";
const Steps = ({ x }: { x: React.ReactNode[] }) => <ol className="mt-6 list-decimal space-y-2 border-t border-line pl-5 pt-5 text-sm text-smoke">{x.map((s, i) => <li key={i}>{s}</li>)}</ol>;
const Out = ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4">{children}</a>;
export default async function Page() {
  await requireAdmin("settings.manage"); const t = await getSettingFresh("tracking");
  return <><Head title="Google & Facebook" about="Visits and sales are reported to your Google and Facebook accounts." />
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <Card title="Google tag"><p className="mb-5 text-sm text-smoke">Paste the ID or the whole code from Google. One ID is enough: if your GTM- container already holds the G- number, use only the GTM- ID, or every visit counts twice.</p><TagForm key={t.googleTag} kind="google" value={t.googleTag} />
        <Steps x={[<>Open <Out to="https://analytics.google.com/">Google Analytics</Out>, Admin, Data streams, and choose your website.</>, "Open View tag instructions, Install manually, and copy the code.", "Paste it above and press Save."]} /></Card>
      <Card title="Facebook Pixel"><p className="mb-5 text-sm text-smoke">Paste the Pixel ID or the whole code from Facebook.</p><TagForm key={t.metaPixelId} kind="pixel" value={t.metaPixelId} />
        <Steps x={[<>Open <Out to="https://business.facebook.com/events_manager2">Events Manager</Out>, Connect data, Web, and give the pixel a name.</>, "Copy the ID under its name (also called Dataset ID).", "Paste it above and press Save.", <>To prove the domain is yours, put Facebook’s code under <Link href="/admin/seo" className="text-ink underline underline-offset-4">SEO</Link>, Prove the site is yours.</>]} /></Card>
      <Card title="Does it work?"><p className="mb-5 text-sm text-smoke">Makes one visit to your About page and watches whether it reaches Google and Facebook.</p><TagCheck google={t.googleTag} pixel={t.metaPixelId} /></Card>
      <Card title="What is reported"><p className="text-sm text-smoke">Page views, product views, searches, wishlist, add to bag, checkout started, purchases with their amount, sign-ups and messages. The shop itself never sends names, phone numbers, addresses or order links along. If “user-provided data” is on in your Google account, Google also picks up e-mail and phone numbers typed into the page, in scrambled form.</p><details className="mt-5 border-t border-line pt-4"><summary className="w-fit text-sm">Facebook Conversions API</summary><p className="my-4 text-sm text-smoke">Reports purchases that ad blockers hide, with the customer’s contact details in scrambled form. It needs the server function and META_CAPI_TOKEN: see Payments, Connections.</p><SettingsForm group="tracking" fields={[{ key: "metaTestCode", label: "Test code", help: "Only while testing, e.g. TEST12345. Remove it afterwards", kind: "text" }]} value={t} /></details></Card>
    </div></>;
}
