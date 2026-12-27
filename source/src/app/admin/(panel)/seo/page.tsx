import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { appUrl } from "@/lib/mail";
import { audit } from "@/lib/seo";
import { getSettingFresh } from "@/lib/settings";
import type { Field } from "@/lib/fields";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
const T = (key: string, label: string, help?: string, x: Partial<Field> = {}): Field => ({ key, label, help, kind: "text", ...x });
const main: Field[] = [T("title", "Homepage title", "30 to 65 characters. Put your main search words first", { required: true }), T("description", "Homepage description", "80 to 165 characters", { kind: "textarea" }), T("titleTemplate", "Title pattern", "%s becomes the page name", { required: true }), T("lang", "Main language", undefined, { kind: "select", required: true, options: [{ value: "en", label: "English" }, { value: "bn", label: "Bangla" }] }), T("ogImage", "Sharing image", "Shown when a link is shared on Facebook or WhatsApp", { kind: "image" }), { key: "index", label: "Let search engines list the store", kind: "bool" }];
const patterns: Field[] = [T("productTitle", "Product titles", "Use {name}, {brand} and {price}", { required: true, max: 160 }), T("productDescription", "Product descriptions", "Use {name}, {brand}, {price} and {text}", { kind: "textarea", required: true }), T("categoryTitle", "Category titles", "Use {name}", { required: true, max: 160 }), T("returnDays", "Days to report a return", "Told to Google with each product. 0 leaves it out", { kind: "number" }), T("returnFees", "Who pays to send a return back", "Told to Google with each product", { kind: "select", required: true, options: [{ value: "free", label: "The shop (free returns)" }, { value: "customer", label: "The customer" }] })];
const verify: Field[] = [T("googleVerification", "Google Search Console code", "Only the code, from the HTML tag method"), T("bingVerification", "Bing Webmaster code"), T("facebookVerification", "Facebook domain code", "From Meta Business settings, Domains")];
export default async function Page() {
  await requireAdmin("settings.manage");
  const [v, site, content] = await Promise.all([getSettingFresh("seo"), getSettingFresh("site"), getSettingFresh("content")]), { score, checks } = await audit(v, site, content.faq), todo = checks.filter((c) => !c.ok), done = checks.filter((c) => c.ok);
  return (
    <>
      <Head title="SEO" about="How the store appears in Google, and what to improve next." />
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <Card title="Homepage and defaults"><SettingsForm group="seo" fields={main} value={v} /></Card>
          <Card title="Patterns"><p className="-mt-2 mb-5 text-sm text-smoke">Used when a product or category has no search title of its own.</p><SettingsForm group="seo" fields={patterns} value={v} /></Card>
          <Card title="Prove the site is yours"><SettingsForm group="seo" fields={verify} value={v} /></Card>
        </div>
        <div className="space-y-5">
          <Card className="lacquer border-0! text-white"><div className="flex items-center gap-6"><span className="font-serif text-6xl font-light tracking-tight text-gold-soft">{score}</span><div className="flex-1"><p className="font-medium">Setup score out of 100</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15"><div className="gilt h-full rounded-full" style={{ width: `${score}%` }} /></div></div></div><p className="mt-5 text-sm text-white/75">This measures your setup, not your rank. Google decides positions, and new sites usually need months of real content, reviews and links.</p></Card>
          <Card title={todo.length ? `${todo.length} to improve` : "Nothing left to fix"}><ul className="space-y-4">{todo.map((c) => <li key={c.title} className="flex gap-3"><CircleAlert size={18} className="mt-0.5 shrink-0 text-warn" /><div className="min-w-0"><p className="font-medium">{c.href ? <Link href={c.href} className="underline underline-offset-4">{c.title}</Link> : c.title}</p><p className="text-sm text-smoke">{c.help}</p>{!!c.items?.length && <details className="mt-1 text-sm"><summary className="w-fit text-clay-deep">Show {c.items.length}</summary><ul className="mt-1 max-h-48 overflow-y-auto">{c.items.map((i) => <li key={i.href}><Link href={i.href} className="block py-1 underline underline-offset-4">{i.name}</Link></li>)}</ul></details>}</div></li>)}</ul>{done.length > 0 && <details className="mt-5 border-t border-line pt-4"><summary className="w-fit text-sm text-smoke">{done.length} already done</summary><ul className="mt-3 space-y-2 text-sm">{done.map((c) => <li key={c.title} className="flex gap-2.5"><CircleCheck size={17} className="shrink-0 text-good" />{c.title}</li>)}</ul></details>}</Card>
          <Card title="Search preview"><p className="text-sm text-good">{appUrl()}</p><p className="mt-1 text-lg text-[#1a0dab]">{v.title}</p><p className="mt-1 text-sm text-smoke">{v.description}</p></Card>
          <Card title="Files for Google and Facebook"><ul className="space-y-3 text-sm">{[["/api/files/sitemap.xml", "Sitemap", "Download it, upload it next to index.html, then submit it in Search Console. Repeat when you add products"], ["/api/files/feed.xml", "Product feed", "For Google Merchant Center and Facebook catalogues"], ["/api/files/robots.txt", "Robots", "Upload it next to index.html"]].map(([h, t, d]) => <li key={h}><a href={h} className="font-medium underline underline-offset-4">{t}</a><span className="block text-smoke">{d}</span></li>)}</ul></Card>
        </div>
      </div>
    </>
  );
}
