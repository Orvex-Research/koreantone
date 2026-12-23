import { T } from "@/components/I18n";
import Link from "next/link";
import { cx } from "@/lib/format";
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
      <div className={cx("shell grid gap-12 pb-12 pt-14 md:pt-20", c.footerNews ? "lg:grid-cols-[1.3fr_2fr]" : "lg:grid-cols-[1fr_2.4fr]")}>
        <div><Link href="/" aria-label={site.name} className="mb-6 inline-block empty:hidden"><FooterLogo /></Link>{c.footerNews ? <><p className="font-serif text-3xl whitespace-pre-line font-light leading-tight tracking-tight"><T>{c.newsTitle}</T></p><Newsletter dark button={c.newsButton} /></> : <><p className="font-serif text-3xl font-light tracking-tight">{site.name}</p><p className="mt-3 max-w-xs leading-relaxed text-white/65"><T>{site.tagline}</T></p>{social.length > 0 && <p className="mt-6 flex flex-wrap gap-2">{social.map(([t, u]) => <a key={t} href={u} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-sm transition-colors hover:bg-white hover:text-[#111]">{t}</a>)}</p>}</>}</div>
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
