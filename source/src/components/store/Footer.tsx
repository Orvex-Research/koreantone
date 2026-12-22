import { T } from "@/components/I18n";
import Link from "next/link";
import type { SettingValue } from "@/lib/settings";
import type { Content } from "@/lib/content";
import { BottomMark, FooterLogo } from "../Brand";
import type { Lang } from "@/lib/lang";
import { LangSelect } from "./Prefs";
import { Newsletter } from "./Newsletter";

export function Footer({ site, content: c, categories, langs }: { langs: Lang[]; site: SettingValue<"site">; content: Content; categories: { name: string; slug: string }[] }) {
  const social = ([["Instagram", site.instagram], ["Facebook", site.facebook], ["YouTube", site.youtube], ["WhatsApp", site.whatsapp]] as const).filter(([, u]) => /^https:\/\//.test(u));
  const cols: [string, readonly (readonly [string, string])[]][] = [
    [c.footerShopTitle || "Shop", [["All products", "/shop"], ...categories.slice(0, 6).map((x) => [x.name, `/category/${x.slug}`] as const)]],
    [c.footerHelpTitle || "Help", c.footerHelp.map((l) => [l.label, l.href] as const)],
    [c.footerAboutTitle || site.name, c.footerAbout.map((l) => [l.label, l.href] as const)],
  ];
  return (
    <footer className="no-print lacquer mt-0 overflow-hidden text-white">
      <div aria-hidden className="gilt h-px opacity-70" />
      <div className="shell grid gap-14 pb-12 pt-14 md:pt-20 lg:grid-cols-[1.3fr_2fr]">
        <div><Link href="/" aria-label={site.name} className="mb-9 inline-block empty:hidden"><FooterLogo /></Link><p className="font-serif text-3xl whitespace-pre-line font-light leading-tight tracking-tight"><T>{c.newsTitle}</T></p><Newsletter dark button={c.newsButton} /></div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {cols.map(([h, ls], i) => <nav key={i} aria-label={h}><p className="mb-4 font-serif text-lg text-gold-soft"><T>{h}</T></p><ul className="space-y-1">{ls.map(([t, u], k) => <li key={k}><Link href={u} className="inline-block py-1 text-[0.92rem] text-white/70 transition-colors hover:text-white"><T>{t}</T></Link></li>)}</ul></nav>)}
        </div>
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/12 py-6 text-sm text-white/60">
        <p>{c.footerNote || `© ${new Date().getFullYear()} ${site.name}${site.address && `, ${site.address}`}`}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><LangSelect langs={langs} className="hover:text-white" />{site.phone && <a href={`tel:${site.phone}`} className="py-1 hover:text-white">{site.phone}</a>}{site.email && <a href={`mailto:${site.email}`} className="py-1 hover:text-white">{site.email}</a>}{social.map(([t, u]) => <a key={t} href={u} rel="noopener noreferrer" target="_blank" className="py-1 hover:text-white">{t}</a>)}</div>
      </div>
      <BottomMark word={c.watermark || site.name} />
    </footer>
  );
}
