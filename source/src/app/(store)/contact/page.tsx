import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { getSetting } from "@/lib/settings";
import { ContactForm } from "@/components/store/AuthForms";
export const metadata: Metadata = { title: "Contact", description: "Ask us about an order, a product or your skin.", alternates: { canonical: "/contact" } };
export default async function Page() {
  const [s, c] = await Promise.all([getSetting("site"), getSetting("content")]);
  const rows = ([["Email", s.email, `mailto:${s.email}`], ["Phone", s.phone, `tel:${s.phone}`], ["Address", s.address, null]] as const).filter(([, v]) => v);
  return <div className="shell grid gap-12 pt-14 lg:grid-cols-2 lg:gap-24 lg:pt-24"><div><h1 className="display-lg"><T>{c.contactTitle}</T></h1><p className="mt-6 max-w-md whitespace-pre-line text-lg leading-relaxed text-smoke"><T>{c.contactBody}</T></p><dl className="mt-10 space-y-5">{rows.map(([k, v, h]) => <div key={k}><dt className="text-sm text-smoke"><T>{k}</T></dt><dd className="font-serif text-xl">{h ? <a href={h} className="link">{v}</a> : v}</dd></div>)}</dl></div><ContactForm /></div>;
}
