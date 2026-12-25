/**
 * Writes site/config.js from the settings of GitHub or Cloudflare, so the project address and key are not in the repository.
 *   SUPABASE_URL   https://xxxx.supabase.co
 *   SUPABASE_KEY   the Publishable key (sb_publishable_...). Browsers see it, which is what it is made for.
 *   GOOGLE_TAG     optional: the Google tag to start with, until one is saved in Admin, Google & Facebook
 *   SITE_URL       optional: your own domain, for Google and shared links
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = new URL(`${process.env.SITE_DIR ?? "../site"}/`, import.meta.url), env = (k) => (process.env[k] ?? "").trim().replace(/^["']|["']$/g, "");
const stop = (m) => { console.error(`\n${process.env.GITHUB_ACTIONS ? "::error::" : ""}${m}\n`); process.exit(1); };
const url = env("SUPABASE_URL").replace(/\/+$/, "").replace(/\/rest\/v1$/, ""), key = env("SUPABASE_KEY");
if (!url) stop("SUPABASE_URL is missing. Add it in the settings, then run this again.");
if (!key) stop("SUPABASE_KEY is missing. Add your Publishable key in the settings, then run this again.");
if (!/^https:\/\/[a-z0-9.-]+$/i.test(url) && !process.env.LOCAL_TEST) stop("SUPABASE_URL should look like https://xxxx.supabase.co");
let role = ""; try { role = JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString()).role; } catch { /* new keys carry no role */ }
if (key.startsWith("sb_secret_") || role === "service_role") stop("SUPABASE_KEY holds the SECRET key. Everyone could then read and change your shop. Use the Publishable key, and make a new secret key in Supabase.");
if (!key.startsWith("sb_publishable_") && role !== "anon") stop("SUPABASE_KEY should start with sb_publishable_");
let site = env("SITE_URL"); if (site) { try { site = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).href.replace(/\/*$/, "/"); if (!process.env.LOCAL_TEST) site = site.replace(/^http:/, "https:"); } catch { stop("SITE_URL should look like https://example.com"); } }
// The few places that need the full address in plain files, because Google and Facebook read them without running the site.
const OLD = "https://koreantone.com/", edit = (f, fn) => { const p = new URL(f, dir); if (existsSync(p)) writeFileSync(p, fn(readFileSync(p, "utf8"))); };
const names = "index shop product category collections brand ingredient cart checkout order login register forgot reset account track about contact journal policies faq wishlist compare admin 404".split(" ");
for (const n of names) edit(`${n}.html`, (s) => s.replaceAll(OLD, site));
if (site) { edit("sitemap.xml", (s) => s.replaceAll(OLD, site)); edit("robots.txt", (s) => s.replaceAll(OLD, site)); } else edit("robots.txt", (s) => s.replace(/^Sitemap:.*\n?/m, ""));
// A wrong address such as /a/b/c shows this page too, and its files must still be found.
edit("404.html", (s) => s.replace("<head>\n", `<head>\n<base href="${site ? new URL(site).pathname : "/"}">\n`).replace("<head>\r\n", `<head>\r\n<base href="${site ? new URL(site).pathname : "/"}">\r\n`));

// ───── one real page for every product, category, brand, ingredient and article, so search engines and shared links see them without running anything ─────
const esc = (v) => String(v ?? "").replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`), taka = (n) => `৳${Number(n).toLocaleString("en-IN")}`, clip = (v, n = 158) => { const t = String(v).replace(/\s+/g, " ").trim(); return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…`; };
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "").replace(/\s+/g, " ").replace(/\s+([.,:])/g, "$1").trim(), full = (u) => (/^https?:/.test(u ?? "") ? u : site && u ? site + u.replace(/^\//, "") : ""), urls = [], pages = {}; let saved;
/** Google looks for a plain picture on the shop's own address, square and well filled. So the icon from the admin is cut to its content and saved as PNG and favicon.ico. */
async function makeIcons(src) {
  try {
    const at = [process.env.SHARP_DIR, new URL("../source", import.meta.url).pathname].filter(Boolean), load = (d) => { try { return createRequire(`${d}/x.js`)("sharp"); } catch { return null; } }, sharp = at.map(load).find(Boolean); if (!sharp) throw new Error("sharp is not installed");
    const file = /^https?:/.test(src) ? Buffer.from(await (await fetch(src, { signal: AbortSignal.timeout(20_000) })).arrayBuffer()) : readFileSync(new URL(src.replace(/^\//, ""), dir));
    const cut = await sharp(file, { density: 300 }).ensureAlpha().trim().toBuffer(), clear = { r: 255, g: 255, b: 255, alpha: 0 };
    const make = async (n, solid) => { const pad = Math.round(n * (solid ? 0.1 : 0.03)), p = sharp(cut).resize(n - pad * 2, n - pad * 2, { fit: "contain", background: clear }).extend({ top: pad, bottom: pad, left: pad, right: pad, background: clear }); return (solid ? p.flatten({ background: "#ffffff" }) : p).png().toBuffer(); };
    const small = await make(48), out = [[48, small], [180, await make(180, true)], [192, await make(192, true)], [512, await make(512, true)]]; for (const [n, b] of out) writeFileSync(new URL(`icons/icon-${n}.png`, dir), b);
    const h = Buffer.alloc(22); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 48; h[7] = 48; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(small.length, 14); h.writeUInt32LE(22, 18); writeFileSync(new URL("favicon.ico", dir), Buffer.concat([h, small]));
    return true;
  } catch (e) { console.log(`The shop's icon is used from where it is stored: ${e.message}`); return false; }
}
const get = async (path, body) => { const r = await fetch(`${url}/rest/v1/${path}`, { signal: AbortSignal.timeout(25_000), headers: { apikey: key, "Content-Type": "application/json" }, ...(body && { method: "POST", body: JSON.stringify(body) }) }); if (!r.ok) throw new Error(`${path.split("?")[0]} answered ${r.status}`); return r.json(); };
const all = async (path) => { const out = []; for (let at = 0; ; at += 500) { const r = await get(`${path}&limit=500&offset=${at}`); out.push(...r); if (r.length < 500) return out; } };
try {
  const [boot, products, posts] = await Promise.all([get("rpc/kt_boot", {}), all("Products?select=slug,name,tagline,description,benefits,howToUse,effectivePrice,updatedAt,seoTitle,seoDescription,brand:Brands(name,slug),images:ProductImages(url,alt,sort),categories:Categories(name,slug,kind,parentId),variants:ProductVariants(sku,name,priceDelta,active,inventory:Inventory(quantity)),ingredients:ProductIngredient(ingredient:Ingredients(name,slug))&status=eq.PUBLISHED&order=id"), all(`BlogPosts?select=slug,title,excerpt,body,cover,publishedAt,updatedAt,seoTitle,seoDescription&status=eq.PUBLISHED&publishedAt=lte.${new Date().toISOString()}&order=id`)]);
  saved = boot.settings?.tracking;
  const seo = { title: "", description: "", productTitle: "{name} by {brand}: Price in Bangladesh", productDescription: "Buy {name} by {brand} in Bangladesh for {price}. {text}", categoryTitle: "Korean {name} in Bangladesh", ...boot.settings?.seo }, shop = boot.settings?.site?.name?.trim() || "Korean Tone", tpl = seo.titleTemplate?.includes("%s") ? seo.titleTemplate : `%s – ${shop}`;
  const listed = seo.index !== false && !boot.settings?.site?.maintenance, link = (k, slug, t) => `<a href="${k}/${encodeURIComponent(slug)}">${esc(t)}</a>`, list = (r) => `<ul>${r.map((p) => `<li>${link("product", p.slug, p.name)} ${taka(p.effectivePrice)}</li>`).join("")}</ul>`;
  // Text written with "## " and "- " becomes headings and lists.
  const prose = (t) => { const out = []; let items = []; const flush = () => { if (items.length) out.push(`<ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`); items = []; }; for (const l of String(t ?? "").split(/\n+/).map((x) => x.trim()).filter(Boolean)) { if (l.startsWith("- ")) { items.push(l.slice(2)); continue; } flush(); out.push(l.startsWith("## ") ? `<h2>${esc(l.slice(3))}</h2>` : `<p>${esc(l)}</p>`); } flush(); return out.join(""); };
  const from = (r) => (r.length ? taka(Math.min(...r.map((p) => p.effectivePrice))) : ""), cod = boot.settings?.payments?.COD === false ? "" : " Cash on delivery.";
  /** The way to a page and what is on it, in the form search engines read. */
  const shelf = (kind, slug, name, r) => ({ "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", itemListElement: [["Home", site], ["Shop", `${site}shop.html`], [name, `${site}${kind}/${slug}`]].map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: u })) }, { "@type": "ItemList", name, numberOfItems: r.length, itemListElement: r.slice(0, 40).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${site}product/${p.slug}` })) }] });
  const ld = (d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`;
  const make = (kind, slug, { title, about, image, at, body, data, images = [] }) => {
    if (!/^[\w-]+$/.test(slug)) return; // anything else keeps its ?p= address
    const t = tpl.replace("%s", title), here = site ? `${site}${kind}/${slug}` : "", img = full(image);
    let h = readFileSync(new URL(`${kind}.html`, dir), "utf8").replace(/\r\n/g, "\n");
    const put = (re, v) => { h = h.replace(re, () => v); };
    put(/<base [^>]*>\n/, ""); put("<head>\n", '<head>\n<base href="../">\n'); put(/<title>.*?<\/title>/, `<title>${esc(t)}</title>`); put(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(about)}">`);
    put(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(t)}">`); put(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(about)}">`); if (img) put(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(img)}">`);
    if (here) put("</title>\n", `</title>\n<link rel="canonical" href="${esc(here)}">\n`); if (!listed) put("</title>\n", '</title>\n<meta name="robots" content="noindex">\n');
    put(/<div id="root">[^]*?<\/div>\n<div id="wait"/, `<div id="root"><main class="shell"><h1>${esc(title.split(":")[0])}</h1>${image ? `<img src="${esc(/^https?:/.test(image) ? image : image.replace(/^\//, ""))}" alt="${esc(title)}" width="600" loading="lazy">` : ""}${body}<p><a href="shop.html">All products</a></p></main>${data ? ld(data) : ""}</div>\n<div id="wait"`);
    mkdirSync(new URL(`${kind}/`, dir), { recursive: true }); writeFileSync(new URL(`${kind}/${slug}.html`, dir), h); (pages[kind] ??= []).push(slug); if (here) urls.push({ u: here, at, images: images.map(full).filter(Boolean) });
  };
  for (const p of products) {
    const pics = [...p.images].sort((a, b) => a.sort - b.sort).map((i) => i.url), v = { name: p.name, brand: p.brand?.name ?? "", price: taka(p.effectivePrice), text: p.description || p.tagline }, on = p.variants.filter((x) => x.active);
    make("product", p.slug, { title: p.seoTitle || fill(seo.productTitle, v), about: p.seoDescription || clip(fill(seo.productDescription, v)), image: pics[0], images: pics, at: p.updatedAt,
      body: `<p>${esc(v.brand)}, ${v.price}</p><p>${esc(v.text)}</p>${p.benefits?.length ? `<ul>${p.benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}${p.howToUse ? `<h2>How to use</h2><p>${esc(p.howToUse)}</p>` : ""}<p>${p.categories.filter((c) => c.kind === "CATEGORY").map((c) => link("category", c.slug, c.name)).join(", ")}</p>`,
      data: { "@context": "https://schema.org", "@type": "Product", name: p.name, description: v.text || p.name, sku: on[0]?.sku, brand: { "@type": "Brand", name: v.brand }, image: pics.map(full).filter(Boolean), offers: on.map((x) => ({ "@type": "Offer", sku: x.sku, name: x.name, priceCurrency: "BDT", price: p.effectivePrice + x.priceDelta, availability: `https://schema.org/${((Array.isArray(x.inventory) ? x.inventory[0] : x.inventory)?.quantity ?? 0) > 0 ? "InStock" : "OutOfStock"}`, itemCondition: "https://schema.org/NewCondition", ...(site && { url: `${site}product/${p.slug}` }) })) } });
  }
  const has = (f) => products.filter(f); // lists without products are not worth landing on
  for (const c of boot.categories ?? []) { const r = has((p) => p.categories.some((x) => x.slug === c.slug || x.parentId === c.id)); if (r.length) make("category", c.slug, { title: c.seoTitle || fill(seo.categoryTitle, { name: c.name }), data: shelf("category", c.slug, fill(seo.categoryTitle, { name: c.name }), r), about: c.seoDescription || clip(`Buy Korean ${c.name.toLowerCase()} in Bangladesh from ${from(r)}. ${c.description}${cod} Delivery to every district.`), image: c.image, images: [c.image], body: `<p>${esc(c.description)}</p>${list(r)}${prose(c.guide)}` }); }
  for (const b of boot.brands ?? []) { const r = has((p) => p.brand?.slug === b.slug); if (r.length) make("brand", b.slug, { title: `${b.name} Products in Bangladesh`, data: shelf("brand", b.slug, `${b.name} in Bangladesh`, r), about: clip(`${b.name} price in Bangladesh from ${from(r)}: ${r.slice(0, 3).map((p) => p.name).join(", ")}. ${b.description ?? ""}${cod} Delivery to every district.`), image: b.logo, body: `${b.description ? `<p>${esc(b.description)}</p>` : ""}${list(r)}` }); }
  for (const g of boot.ingredients ?? []) { const r = has((p) => p.ingredients.some((x) => x.ingredient?.slug === g.slug)); if (r.length) make("ingredient", g.slug, { data: shelf("ingredient", g.slug, `${g.name} Skincare in Bangladesh`, r), title: `${g.name} Skincare in Bangladesh`, about: clip(`${g.description} See every ${g.name.toLowerCase()} product we carry, with prices in taka.`), image: g.image, images: [g.image], body: `<p>${esc(g.description)}</p>${list(r)}` }); }
  for (const b of posts) make("journal", b.slug, { title: b.seoTitle || b.title, about: b.seoDescription || clip(b.excerpt), image: b.cover, images: [b.cover], at: b.updatedAt, body: prose(b.body), data: { "@context": "https://schema.org", "@type": "BlogPosting", headline: b.title, description: b.excerpt, image: b.cover ? [full(b.cover)] : undefined, datePublished: b.publishedAt ?? undefined, dateModified: b.updatedAt, mainEntityOfPage: `${site}journal/${b.slug}`, author: { "@type": "Organization", name: shop, url: site }, publisher: { "@type": "Organization", name: shop, url: site, logo: { "@type": "ImageObject", url: `${site}icons/icon-512.png` } } } });
  for (const [k, t] of [["shipping", "Delivery in Bangladesh"], ["returns", "Returns"], ["privacy", "Privacy"], ["terms", "Terms"]]) make("policies", k, { title: t, about: clip(String(boot.settings?.policies?.[k] ?? "").replace(/^#+ .*$/gm, "").replace(/\s+/g, " ")) || `${t} at ${shop}: how it works, in plain words.`, body: prose(boot.settings?.policies?.[k]) });
  // The browser tab, the home screen and Google show the shop's own icon and name.
  const icon = boot.settings?.brand?.icon, own = icon ? await makeIcons(icon) : false; if (!own) writeFileSync(new URL("manifest.json", dir), JSON.stringify({ name: shop, short_name: shop.slice(0, 24), start_url: "index.html", display: "standalone", background_color: "#ffffff", theme_color: boot.settings?.brand?.primary || "#f6e0da", icons: icon ? [{ src: icon, sizes: "any", type: `image/${/\.(png|jpe?g|svg)/.exec(icon)?.[1]?.replace("jpg", "jpeg").replace("svg", "svg+xml") ?? "webp"}` }] : [192, 512].map((n) => ({ src: `icons/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })) }));
  if (own) writeFileSync(new URL("manifest.json", dir), JSON.stringify({ name: shop, short_name: shop.slice(0, 24), start_url: "index.html", display: "standalone", background_color: "#ffffff", theme_color: boot.settings?.brand?.primary || "#f6e0da", icons: [192, 512].map((n) => ({ src: `icons/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })) }));
  if (own) for (const f of [...names.map((n) => `${n}.html`), ...Object.entries(pages).flatMap(([k, v]) => v.map((x) => `${k}/${x}.html`))]) edit(f, (h) => h.replace('<link rel="icon" ', () => `<link rel="icon" type="image/png" sizes="48x48" data-of="${esc(icon)}" `));
  if (icon && !own) for (const f of [...names.map((n) => `${n}.html`), ...Object.entries(pages).flatMap(([k, v]) => v.map((x) => `${k}/${x}.html`))]) edit(f, (h) => h.replace(/(<link rel="(?:icon|apple-touch-icon)" href=")[^"]*/g, (_, a) => a + esc(icon)));
  // The shop's own colours and dark mode stand in the page itself, so not even a first visitor sees the standard ones flash by.
  const { themeCss, DEFAULT_THEME } = await import("./theme.mjs"), safe = (x) => JSON.stringify(x).replace(/</g, "\\u003c"), colours = `<script>window.KT_CSS = ${safe(themeCss({ ...DEFAULT_THEME, ...boot.settings?.brand }))}; window.KT_DISPLAY = ${safe(boot.settings?.display ?? {})};</script>`;
  for (const f of [...names.map((n) => `${n}.html`), ...Object.entries(pages).flatMap(([k, v]) => v.map((x) => `${k}/${x}.html`))]) edit(f, (h) => h.replace("<!--colours-->", () => colours));
  if (!boot.settings?.site?.announcement) edit("index.html", (h) => h.replaceAll('<u class="lacquer"></u>', "").replace("fog film strip", "fog film"));
  // The blurred first picture shows the shop's own headline and photograph.
  const hero = (boot.home ?? []).find((x) => x.type === "HERO")?.content;
  if (hero?.film === false) edit("index.html", (h) => { const b = /<template id="bottle">([^]*?)<\/template>/.exec(h)?.[1]; return b ? h.replace(/(<div id="wait" aria-hidden="true">)[^]*?(<\/div>\n<script>)/, (_, x, y) => x + b + y) : h; });
  else if (hero?.title) edit("index.html", (h) => { const lines = hero.title.split("\n"); let k = 0; h = h.replace(/(<span data-tl [^>]*>)[^<]*/g, (_, a) => a + esc(lines[k++] ?? "")); for (const [x, v] of [["b", hero.body], ["c", hero.ctaLabel], ["d", hero.cta2Label]]) h = h.replace(new RegExp(`<(p|span)( class="[^"]*") data-t${x}>[^<]*</\\1>`), (_, n, c) => (v ? `<${n}${c} data-t${x}>${esc(v)}</${n}>` : "")); return h; });
  if (hero?.title) edit("index.html", (h) => { const lines = hero.title.split("\n"); let k = 0; return h.replace(/(<span data-t [^>]*>)[^<]*/g, (_, a) => { k %= 4; const w = (lines[k >> 1] ?? "").split(" "), n = Math.max(1, w.length - Math.floor(w.length / 2)), v = (k % 2 ? w.slice(n) : w.slice(0, n)).join(" "); k++; return a + esc(v); }).replace(/(<div class="fog aurora">[^]*?<img src=")[^"]*/, (m, a) => (hero.image ? a + esc(/^https?:/.test(hero.image) ? hero.image : hero.image.replace(/^\//, "")) : m)); });
  // The homepage and the shop link straight to the goods.
  const front = `<h2>Products</h2>${list(products.slice(0, 60))}<h2>Categories</h2><ul>${(boot.categories ?? []).filter((c) => pages.category?.includes(c.slug)).map((c) => `<li>${link("category", c.slug, fill(seo.categoryTitle, { name: c.name }))}</li>`).join("")}</ul>`;
  // Who the shop is, and the questions people ask before they order.
  const into = (f, more) => edit(f, (h) => h.replace("</main>", () => `${more}</main>`)), s = boot.settings?.site ?? {}, faq = (boot.settings?.content?.faq ?? JSON.parse(readFileSync(new URL("./faq.json", import.meta.url), "utf8"))).filter((x) => x.q && x.a);
  if (site) into("index.html", ld({ "@context": "https://schema.org", "@graph": [{ "@type": "OnlineStore", "@id": `${site}#store`, name: shop, url: site, logo: `${site}icons/icon-512.png`, description: seo.description || s.tagline, areaServed: { "@type": "Country", name: "Bangladesh" }, currenciesAccepted: "BDT", sameAs: [s.facebook, s.instagram, s.youtube].filter((u) => /^https:/.test(u ?? "")), ...((s.phone || s.email) && { contactPoint: { "@type": "ContactPoint", contactType: "customer service", ...(s.phone && { telephone: s.phone }), ...(s.email && { email: s.email }), areaServed: "BD" } }) }, { "@type": "WebSite", "@id": `${site}#website`, name: shop, url: site, publisher: { "@id": `${site}#store` } }] }));
  into("faq.html", faq.map((x) => `<h2>${esc(x.q)}</h2><p>${esc(x.a)}</p>`).join("") + ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }));
  if (s.aboutBody) into("about.html", prose(s.aboutBody));
  for (const n of ["index", "shop"]) edit(`${n}.html`, (h) => h.replace(/<\/main>/, () => `${front}</main>`).replace(...(n === "index" && seo.title ? [/<title>.*?<\/title>/, () => `<title>${esc(seo.title)}</title>`] : ["\u0000", ""])).replace(...(n === "index" && seo.description ? [/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(seo.description)}">`] : ["\u0000", ""])));
  if (site) {
    const row = ({ u, at, images = [] }) => `<url><loc>${esc(u)}</loc>${at ? `<lastmod>${new Date(at).toISOString().slice(0, 10)}</lastmod>` : ""}${images.map((i) => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join("")}</url>`;
    writeFileSync(new URL("sitemap.xml", dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[...["", "shop.html", "collections.html", "about.html", "contact.html", "faq.html", "journal.html"].map((u) => ({ u: site + u })), ...urls].map(row).join("\n")}\n</urlset>\n`);
  }
  // Pages that changed lately, for the search engines that take a note (IndexNow: Bing, Yandex, Seznam, Naver). Google reads the sitemap instead.
  if (site && listed) { const lately = Date.now() - 2 * 86400e3; writeFileSync(new URL("../deploy/changed.json", import.meta.url), JSON.stringify([site, ...urls.filter((x) => x.at && +new Date(x.at) > lately).map((x) => x.u)])); }
  console.log(`Pages written: ${Object.entries(pages).map(([k, v]) => `${v.length} ${k}`).join(", ")}.`);
} catch (e) { for (const k of Object.keys(pages)) delete pages[k]; console.warn(`${process.env.GITHUB_ACTIONS ? "::warning::" : ""}The product pages for search engines were skipped: ${e.message}. The shop itself works.`); }
// Addresses are resolved from the shop's own folder, also on product/rose-serum.
for (const n of names) if (n !== "404" && !/<base /.test(existsSync(new URL(`${n}.html`, dir)) ? readFileSync(new URL(`${n}.html`, dir), "utf8") : "<base ")) edit(`${n}.html`, (h) => h.replace(/<head>\r?\n/, '<head>\n<base href="./">\n'));
// A new address each time, so no browser keeps yesterday's list of pages.
for (const f of [...names.map((n) => `${n}.html`), ...Object.entries(pages).flatMap(([k, v]) => v.map((x) => `${k}/${x}.html`))]) edit(f, (h) => h.replace(/config\.js\?v=[\w]*/g, `config.js?v=${Date.now().toString(36)}`));
// The Google tag stands in every page exactly as Google asks for it: right at the top, readable without running anything.
const wanted = String(saved?.googleTag ?? env("GOOGLE_TAG")).toUpperCase(), tag = /^((GTM|GT|G)-[A-Z0-9]{4,14}|AW-\d{6,14})$/.test(wanted) ? wanted : "", gtm = tag.startsWith("GTM-");
// Google also knows the shop by its address without the lock (http). Those visitors go to the safe one.
const safeOnly = site.startsWith("https:") ? `<script>if (location.protocol === "http:" && location.host === "${new URL(site).host}") location.replace("https:" + location.href.slice(5));</script>\n` : "";
const google = tag && `<!-- Google tag -->\n<script async src="https://www.googletagmanager.com/${gtm ? "gtm.js" : "gtag/js"}?id=${tag}"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  if (window.KT_SHY) gtag('set', {page_location: location.origin + location.pathname});\n  gtag('js', new Date());${gtm ? "" : `\n  gtag('config', '${tag}');`}\n  window.KT_TAG = '${tag}';\n</script>\n`;
for (const f of [...names.map((n) => `${n}.html`), ...Object.entries(pages).flatMap(([k, v]) => v.map((x) => `${k}/${x}.html`))]) edit(f, (h) => h.replace(/<!--google-->\r?\n/, () => safeOnly + google));
writeFileSync(new URL("config.js", dir), `window.KT_CONFIG = ${JSON.stringify({ url, key, site: site.replace(/\/$/, ""), tag, pages })};\n`);
console.log(`config.js is ready${site ? ` for ${site}` : ""}.`);
