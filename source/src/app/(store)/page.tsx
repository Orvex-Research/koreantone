import { Boundary } from "@/components/three/Safe3D";
import { T } from "@/components/I18n";
import type { ReactNode } from "react";
import { Later } from "@/components/home/Later";
import Link from "next/link";
import { lazy, refresh } from "@/web/router";
import { cached } from "@/lib/cache";
import { db } from "@/lib/db";
import { getBanners, getFeatured, getHome, getModel, getNav, getPosts, getProductsByIds, type ProductCard } from "@/lib/catalog";
import { getSetting } from "@/lib/settings";
import { Hero } from "@/components/home/Hero";
import { Film } from "@/components/home/Film";
import { Pieces } from "@/components/home/Pieces";
import { FILM_STEPS } from "@/lib/sections";
import { Banners, Collections, Detail, Editorial, Gallery, Glow, Ingredients, Story, VideoBlock, Viewer } from "@/components/home/Sections";
import { Slides } from "@/components/home/Slides";
import { Carousel } from "@/components/home/Carousel";
import { Reveal } from "@/components/home/anim";
import { Newsletter } from "@/components/store/Newsletter";
import { PostCard } from "@/components/store/PostCard";
import type { Metadata } from "next";
import { Empty } from "@/components/ui";
import { getZones } from "@/lib/seo";
import { Guide, Shelf, Trust } from "@/components/home/Extras";

/** The list under Products can hold a thousand names, down to water and thickeners. The homepage shows seven that people ask for, one of each kind, and asks for those alone. */
const KNOWN = [["Niacinamide"], ["Centella Asiatica", "Centella Asiatica Extract"], ["Hyaluronic Acid", "Sodium Hyaluronate"], ["Snail Mucin", "Snail Secretion Filtrate"], ["Rice Extract", "Oryza Sativa (Rice) Extract", "Rice Bran Oil"], ["Propolis", "Propolis Extract"], ["Ginseng", "Panax Ginseng Extract", "Panax Ginseng Root Extract"], ["Panthenol"], ["Ceramide NP"], ["Salicylic Acid"], ["Retinal", "Retinol"], ["Tranexamic Acid"]];
const getIngredients = cached("known-ingredients", async () => {
  type I = { id: string; name: string; korean: string; slug: string; description: string; image: string | null }; const ok = (x?: I) => !!x?.image && !!x.description, rows = (await db.ingredient.findMany({ where: { name: { in: KNOWN.flat() } } })) as I[];
  const best = KNOWN.map((k) => k.map((n) => rows.find((r) => r.name === n)).find(ok)).filter((x): x is I => !!x).slice(0, 7); if (best.length > 2) return best;
  return ((await db.ingredient.findMany({ orderBy: { name: "asc" }, take: 40 })) as I[]).filter(ok).slice(0, 7);
});
const pick = async (ids: string[] | undefined, n: number) => { const r = ids?.length ? await getProductsByIds(ids) : []; return (r.length ? r : await getFeatured(n)).slice(0, Math.max(n, ids?.length ?? 0)); };
/** A product set to "No 3D", or an empty shop, still gets the house bottle in the opening scene. */
const solid = (m?: ProductCard["model"]): ProductCard["model"] => (m && m.shape !== "none" ? m : { shape: "dropper", tint: "#dc927c", cap: "#c08a6a", url: null, name: "Radiance Serum", brand: "Korean Tone" } as ProductCard["model"]);
const spotRows = cached("spots", (ids: string[]) => db.product.findMany({ where: { id: { in: ids } }, select: { id: true, benefits: true, tagline: true, howToUse: true, ingredients: { take: 1, orderBy: { sort: "asc" }, include: { ingredient: true } } } }));
const spots = async (items: ProductCard[]) => {
  const rows = await spotRows(items.map((i) => i.id));
  return items.map((p) => {
    const r = rows.find((x) => x.id === p.id), ing = r?.ingredients[0]?.ingredient;
    return { ...p, spots: [{ title: r?.tagline || p.name, text: r?.benefits[0] ?? "" }, ing ? { title: ing.name, text: ing.description } : { title: "Made to last", text: r?.benefits[1] ?? "" }, { title: "How to use", text: r?.howToUse ?? "" }].filter((s) => s.text) };
  });
};

/** Runs `f` once the opening has played, or as soon as someone scrolls. Drawing the rest of the page under the moving water would make it stutter. */
const afterOpening = (f: () => void) => {
  const on = ["kt:arrived", "wheel", "touchmove", "keydown", "scroll"], go = () => { on.forEach((e) => window.removeEventListener(e, go)); f(); };
  if (!document.getElementById("wait") && !document.getElementById("drop")) return f();
  on.forEach((e) => window.addEventListener(e, go, { passive: true }));
};

export const metadata: Metadata = { alternates: { canonical: "/" } };
export default async function Home() {
  const sections = await getHome();
  // Section content was validated against its type when it was saved.
  const render = async (s: { id: string; type: string; label: string; content: unknown }) => {
    const c = s.content as any;
    switch (s.type) {
      case "HERO": if (c.film !== false) { const lead = c.filmProduct?.length ? (await getProductsByIds(c.filmProduct))[0] : null; return <Film strip={!!(await getSetting("site")).announcement} c={{ ...c, steps: c.steps?.length ? c.steps : FILM_STEPS }} shop={lead ? { slug: lead.slug, name: lead.name } : null} />; } else { const own = c.model && (await getModel(c.model)), lead = (await pick(c.products, 1))[0], model = own ? own.model : solid(lead?.model), chip = own ? own.product : lead?.model.shape !== "none" ? lead : null; return model ? <Hero c={{ ...c, chapters: c.chapters ?? [] }} model={model} pick={chip ? { slug: chip.slug, name: chip.name, brand: chip.brand, now: chip.now, image: chip.images[0]?.url ?? null } : null} /> : null; }
      case "STORY": return <Story c={c} />;
      case "VIDEO": return <VideoBlock c={c} />;
      case "SLIDES": { const items = await getBanners("SLIDER"); return items.length ? <Slides items={items} effect={c.effect || "coverflow"} seconds={Math.max(3, Number(c.seconds) || 6)} label={s.label} /> : null; }
      case "INGREDIENTS": { const items = await getIngredients(); return items.length ? <Ingredients c={c} items={items} /> : null; }
      case "GLOW": return <Glow c={c} />;
      case "GALLERY": { const items = await pick(c.products, 8); return items.length ? <Gallery c={c} items={items} /> : null; }
      case "DETAIL": return <Detail c={c} />;
      case "VIEWER": {
        const own = (await Promise.all(((c.models ?? []) as string[]).map((id) => getModel(id)))).flatMap((m, i) => (m ? [{ ...(m.product ?? { id: `m${i}`, slug: "", now: 0, images: [] }), name: m.name, model: m.model }] : []));
        // Models chosen on their own replace the featured fallback, but not products the admin picked.
        const rest = own.length && !c.products?.length ? [] : await spots((await pick(c.products, 5)).filter((x) => x.model.shape !== "none").slice(0, 5));
        return own.length + rest.length ? <Viewer c={c} items={[...own, ...rest]} /> : null;
      }
      case "CAROUSEL": { const items = await pick(c.products, 6); return items.length ? <Carousel title={c.title} items={items} /> : null; }
      case "COLLECTIONS": { const items = (await getNav()).categories.filter((x) => x.featured && x.image); return items.length ? <Collections c={c} items={items} /> : null; }
      case "BANNERS": { const items = await getBanners("HOME"); return items.length ? <Banners items={items} /> : null; }
      case "EDITORIAL": return <Editorial c={c} />;
      case "JOURNAL": { const posts = await getPosts(3); return posts.length ? <section className="shell py-12 md:py-20"><div className="mb-7 md:mb-10 flex flex-wrap items-end justify-between gap-5"><Reveal text={c.title || "Journal"} className="display-lg" /><Link href="/journal" className="link font-semibold"><T>Read the journal</T></Link></div><div className="no-bar -mx-[1.15rem] flex snap-x snap-mandatory scroll-px-[1.15rem] gap-4 overflow-x-auto px-[1.15rem] md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0">{posts.map((p) => <div key={p.id} className="w-[76vw] shrink-0 snap-start sm:w-[22rem] md:w-auto"><PostCard p={p} /></div>)}</div></section> : null; }
      case "NEWSLETTER": return <section className="shell pb-12 pt-5 md:pb-20 md:pt-8"><div className="aurora relative flex overflow-hidden rounded-[28px] px-5 md:rounded-[40px] flex-col items-center py-16 text-center md:py-28"><Reveal text={c.title} className="display-lg" />{c.body && <p className="mt-6 max-w-md text-lg"><T>{c.body}</T></p>}<div className="w-full max-w-md"><Newsletter button={(await getSetting("content")).newsButton} /></div></div></section>;
      default: return null;
    }
  };
  const page = (kids: ReactNode) => <div data-home>{kids}</div>;
  // A first visit does not wait for every product, review and article: the opening scene comes first, the rest follows from below the screen.
  const first = lazy && sections[0]?.type === "HERO" && document.getElementById("wait") ? render(sections[0]) : null, rest = below(sections, render);
  if (first) {
    const el = await first, all = rest.then(() => true, () => true);
    if (el && !(await Promise.race([all, new Promise<boolean>((r) => setTimeout(() => r(false), 40))]))) { void all.then(() => afterOpening(() => refresh(true))); return page([<div key={sections[0]!.id}>{/* the same frame as below, or the opening scene would be built a second time */}<Boundary fallback={null}>{el}</Boundary></div>, <div key="soon" className="min-h-svh" />]); }
  }
  return page(await rest);
}
async function below(sections: Awaited<ReturnType<typeof getHome>>, render: (s: any) => Promise<ReactNode>) {
  const [text, zones, pay, seo, nav] = await Promise.all([getSetting("content"), getZones(), getSetting("payments"), getSetting("seo"), getNav()]), shelf = text.shelf ? await getFeatured(9) : [];
  const film = sections[0]?.type === "HERO" && (sections[0].content as { film?: boolean }).film !== false;
  const top = <div key="top"><Boundary fallback={null}><Later id="top">{text.trust && <Trust zones={zones} cod={pay.COD !== false} days={seo.returnDays} />}{shelf.length > 0 && (film ? <Pieces title={text.shelfTitle} items={shelf.slice(0, 8)} /> : <Shelf title={text.shelfTitle} items={shelf} />)}</Later></Boundary></div>;
  const guide = text.guide && <Boundary key="guide" fallback={null}><Later id="guide"><Guide title={text.guideTitle} text={text.guideText} cats={nav.categories.filter((c) => c.kind === "CATEGORY" && c.description.length > 3)} faq={text.faq.slice(0, 5)} /></Later></Boundary>;
  const nodes = await Promise.all(sections.map(async (s) => ({ id: s.id, el: await render(s) })));
  return nodes.length ? [...nodes.flatMap((n, i) => [<div key={n.id}><Boundary fallback={null}>{i === 0 ? n.el : n.el && <Later id={n.id} awake={sections[i]?.type === "HERO"}>{n.el}</Later>}</Boundary></div>, ...(i === 0 ? [top] : [])]), guide] : <div className="shell pt-40"><Empty title="The homepage has no visible sections" body="Turn sections on in Admin, Homepage builder."><Link href="/shop" className="btn btn-ink"><T>Visit the shop</T></Link></Empty></div>;
}
