import { cookies, headers } from "next/headers";
import Image from "next/image";
import { I18nProvider, T } from "@/components/I18n";
import { CoverSeen, OfferPoster, PushAsk } from "@/components/store/Offers";
import { LangGuess } from "@/components/store/Prefs";
import { getLang, getWords } from "@/lib/i18n";
import { ipBlocked } from "@/lib/guard";
import { ipOf } from "@/lib/net";
import { sha256 } from "@/lib/crypto";
import { getNav } from "@/lib/catalog";
import { getSetting, stepWords } from "@/lib/settings";
import { getBrand } from "@/lib/brand";
import { storeLd } from "@/lib/seo";
import { JsonLd } from "@/components/store/JsonLd";
import { Logo } from "@/components/Brand";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { Overlays } from "@/components/store/Overlays";
import { NewsCenter } from "@/components/store/NewsCenter";
import { Visits } from "@/components/store/Visits";
import { Cursor, SmoothScroll } from "@/components/store/Motion";
import { MetaPixel } from "@/components/store/MetaPixel";

const seen = () => { try { return !!sessionStorage.getItem("kt_seen"); } catch { return true; } };
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [seo, brand, site, content, tracking, nav] = await Promise.all([getSetting("seo"), getBrand(), getSetting("site"), getSetting("content"), getSetting("tracking"), getNav()]);
  const [{ lang, langs, guess }, display, popup, alerts, jar] = await Promise.all([getLang(), getSetting("display"), getSetting("popup"), getSetting("alerts"), cookies()]);
  const words = await getWords(lang), now = new Date();
  if (await ipBlocked(ipOf(await headers()))) return (
    <main className="aurora relative grid min-h-svh place-items-center overflow-hidden px-6 text-center"><div className="relative flex flex-col items-center"><Logo scale={1.4} /><h1 className="display-md mx-auto mt-10 max-w-2xl"><I18nProvider lang={lang} words={words}><T>{"This service isn't available from your connection. Please contact us."}</T></I18nProvider></h1>{site.email && <a className="link mt-8 inline-block" href={`mailto:${site.email}`}>{site.email}</a>}</div></main>
  );
  const offer = popup.on && (!popup.startsAt || new Date(popup.startsAt) <= now) && (!popup.endsAt || new Date(popup.endsAt) > now) ? popup : null;
  void jar; const cover = display.loader !== "off" && !seen();
  if (site.maintenance) return (
    <main className="aurora relative grid min-h-svh place-items-center overflow-hidden px-6 text-center"><div className="relative flex flex-col items-center"><Logo scale={1.4} /><h1 className="display-md mx-auto mt-10 max-w-2xl">{site.maintenanceMessage}</h1>{site.email && <a className="link mt-8 inline-block" href={`mailto:${site.email}`}>{site.email}</a>}</div></main>
  );
  const parents = new Set(nav.categories.map((c) => c.parentId));
  const cats = nav.categories.filter((c) => c.kind === "CATEGORY" && !parents.has(c.id));
  return (
    <I18nProvider lang={lang} words={words}>
      {cover && <div className="cover" aria-hidden>{display.loader === "photo" && display.loaderImage ? <Image src={display.loaderImage} alt="" fill priority sizes="100vw" /> : <div className="flex flex-col items-center"><Logo scale={1.5} max={280} /><div className="cover-bar" /></div>}</div>}
      <CoverSeen />
      {guess && <LangGuess langs={langs} />}
      <MetaPixel id={tracking.metaPixelId} />
      <JsonLd data={storeLd(site, seo, brand.v)} />
      <SmoothScroll />
      <Header announcement={site.announcement} menu={content.menu} categories={cats} langs={langs} themes={display.themeToggle} />
      <main id="main" className="min-h-[60svh]">{children}</main>
      <Footer site={site} content={content} categories={cats} langs={langs} />
      <Overlays />
      {offer && <OfferPoster key={lang} p={{ image: offer.style === "picture" ? offer.image : null, design: offer.style === "design", title: offer.title, text: offer.text, code: offer.code, button: offer.button, href: offer.href, where: offer.where, often: offer.often, delay: offer.delay, v: sha256(JSON.stringify([offer.style, offer.image, offer.title, offer.text, offer.code])).slice(0, 10) }} />}
      {alerts.push && alerts.ask && <PushAsk text={alerts.askText} delay={alerts.askDelay} />}
      <NewsCenter steps={stepWords(alerts)} />
      <Visits />
      <Cursor />
    </I18nProvider>
  );
}
