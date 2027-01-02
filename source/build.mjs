/** Turns source/src into the plain files of site/. Only needed if a programmer changes the code: the finished site never runs this. */
import * as esbuild from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import SHARED from "./src/web/shared-names.mjs";
const here = import.meta.dirname, src = path.join(here, "src"), out = path.join(here, "../site"), S = (p) => path.join(src, p);
const NEXT = { "@supabase/realtime-js": "realtime.ts", "next/link": "link.tsx", "next/image": "image.tsx", "next/navigation": "navigation.ts", "next/headers": "headers.ts", "next/dynamic": "dynamic.tsx", "next/script": "script.tsx", next: "types.ts", "@prisma/client": "types.ts", "server-only": "empty.ts", "react/jsx-runtime": "jsx/jsx-runtime.ts" };
const find = (p) => [p, `${p}.ts`, `${p}.tsx`, `${p}/index.tsx`, `${p}/index.ts`].find((f) => existsSync(f) && statSync(f).isFile());
/** Files fetched only when needed: the 3D library and the PDF maker. */
const LAZY = { [S("components/three/HeroScene.tsx")]: ["3d", "HeroScene"], [S("components/three/Viewer3D.tsx")]: ["3d", "Viewer3D"], [S("components/three/Parcel3D.tsx")]: ["3d", "Parcel3D"], [S("web/files.ts")]: ["files", "files"], [S("components/store/MapPin.tsx")]: ["map", "MapPin"] };
const plugin = (name) => ({ name: "kt", setup(b) {
  b.onResolve({ filter: /.*/ }, (a) => {
    if (a.namespace !== "file" && a.namespace !== "") return;
    if (a.path === "react/jsx-runtime.js" && (name === "store" || name === "admin")) return { path: path.join(here, "node_modules/react/jsx-runtime.js") };
    const mine = !a.importer.includes("node_modules"); let to = null;
    if (NEXT[a.path] && (mine || /^(next|@supabase)/.test(a.path))) to = path.join(src, "shims", NEXT[a.path]);
    else if (a.path.startsWith("@/")) to = find(S(a.path.slice(2)));
    else if (a.path.startsWith(".") && mine) to = find(path.join(a.resolveDir, a.path));
    if (name === "store" && to === S("lib/admin-api.ts")) return { path: "admin-api", namespace: "none" };
    if (to && a.kind === "dynamic-import" && LAZY[to]) return { path: LAZY[to].join("|"), namespace: "lazy" };
    if (name !== "store" && name !== "admin") {
      const id = to ? path.relative(here, to).replaceAll("\\", "/") : a.path === "react/jsx-runtime" ? "react/jsx-runtime.js" : a.path;
      if (SHARED.includes(id) && a.kind !== "entry-point") return { path: id, namespace: "shared" };
    }
    if (to) return { path: to };
  });
  // The validator carries forty languages of error messages; the site brings its own words.
  b.onLoad({ filter: /zod[\\/]v4[\\/]locales[\\/]index\.js$/ }, () => ({ contents: 'export { default as en } from "./en.js";' }));
  b.onLoad({ filter: /.*/, namespace: "none" }, () => ({ contents: "export const A = {};" }));
  b.onLoad({ filter: /.*/, namespace: "shared" }, (a) => ({ contents: `module.exports = window.KT.m[${JSON.stringify(a.path)}]`, loader: "js" }));
} });
const lazyLoader = { name: "lazy", setup(b) { b.onLoad({ filter: /.*/, namespace: "lazy" }, (a) => { const [f, k] = a.path.split("|"); return { contents: `module.exports = { then: (ok, no) => window.KT.load(${JSON.stringify(f)}).then((x) => ok({ ...x[${JSON.stringify(k)}] }), no) };`, loader: "js" }; }); } };
const common = { bundle: true, format: "iife", target: "es2022", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, loader: { ".ttf": "binary", ".json": "json" }, legalComments: "none", logLevel: "warning", charset: "utf8", keepNames: false, minifySyntax: true, minifyWhitespace: true, minifyIdentifiers: true };
rmSync(path.join(out, "js"), { recursive: true, force: true });
const first = (entry) => `${SHARED.map((s, i) => `import * as m${i} from ${JSON.stringify(s.startsWith("src/") ? `./${s}` : s)};`).join("\n")}
window.KT = { m: { ${SHARED.map((s, i) => `${JSON.stringify(s)}: m${i}`).join(", ")} }, x: {}, v: (document.currentScript?.src ?? "").split("?v=")[1] ?? "0", load: (f) => (window.KT.x[f] ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/" + f + ".js?v=" + window.KT.v; s.onload = () => ok(window.KT[f]); s.onerror = () => { delete window.KT.x[f]; no(new Error("A part of the page couldn't be loaded.")); }; document.head.append(s); })) };
import ${JSON.stringify(entry)};`;
for (const n of ["store", "admin"]) {
  // The shared table has to exist before the page code runs, so it is its own first import.
  writeFileSync(path.join(here, `.${n}-first.js`), first("./.nothing.js").replace(/\nimport "\.\/\.nothing\.js";/, ""));
  writeFileSync(path.join(here, `.${n}.js`), `import "./.${n}-first.js";\nimport "./src/web/${n}.tsx";`);
}
writeFileSync(path.join(here, ".3d.js"), `import * as HeroScene from "./src/components/three/HeroScene.tsx"; import * as Viewer3D from "./src/components/three/Viewer3D.tsx"; import * as Parcel3D from "./src/components/three/Parcel3D.tsx"; window.KT["3d"] = { HeroScene, Viewer3D, Parcel3D };`);
writeFileSync(path.join(here, ".files.js"), `import * as files from "./src/web/files.ts"; window.KT.files = { files };`);
writeFileSync(path.join(here, ".map.js"), `import * as MapPin from "./src/components/store/MapPin.tsx"; window.KT.map = { MapPin };`);
// The colour rules on their own, for deploy/config.mjs: a first visitor then sees the shop's colours from the very first moment.
await esbuild.build({ entryPoints: [path.join(src, "lib/theme.ts")], outfile: path.join(here, "../deploy/theme.mjs"), bundle: true, minify: true, format: "esm", platform: "neutral", tsconfigRaw: {} });
// The standard questions and answers, which the deploy step writes into the page as plain text.
await esbuild.build({ entryPoints: [path.join(src, "lib/content.ts")], outfile: path.join(here, ".content.mjs"), bundle: true, format: "esm", platform: "node", tsconfigRaw: { compilerOptions: { paths: { "@/*": ["./src/*"] }, baseUrl: here } } });
writeFileSync(path.join(here, "../deploy/faq.json"), JSON.stringify((await import(`./.content.mjs?${Date.now()}`)).CONTENT.parse({}).faq, null, 1)); rmSync(path.join(here, ".content.mjs"));
const made = await Promise.all(["store", "admin", "3d", "files", "map"].map((n) => esbuild.build({ ...common, entryPoints: [path.join(here, `.${n}.js`)], outfile: path.join(out, "js", `${n}.js`), plugins: [lazyLoader, plugin(n)], metafile: true })));
for (const n of ["store-first", "admin-first", "store", "admin", "3d", "files", "map"]) rmSync(path.join(here, `.${n}.js`));
// ───── styles and fonts ─────
mkdirSync(path.join(out, "css"), { recursive: true }); mkdirSync(path.join(out, "fonts"), { recursive: true });
const nm = path.join(here, "node_modules"); let faces = "";
for (const [p, f] of [["@fontsource-variable/playfair-display", "index.css"], ["@fontsource-variable/playfair-display", "wght-italic.css"], ["@fontsource-variable/hahmlet", "index.css"], ["@fontsource-variable/hanken-grotesk", "index.css"], ["@fontsource/hind-siliguri", "bengali-400.css"], ["@fontsource/hind-siliguri", "bengali-600.css"]]) {
  // Very old browsers' .woff copies are left out.
  const css = readFileSync(path.join(nm, p, f), "utf8").replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, "");
  faces += css.replace(/url\(\.\/files\/([^)]+)\)/g, (_, n) => { cpSync(path.join(nm, p, "files", n), path.join(out, "fonts", n)); return `url(../fonts/${n})`; });
}
// The sign of the taka stands on every price. Alone it takes 1 KB, so an English page need not fetch the whole Bangla typeface for it.
for (const w of [400, 600]) { const n = `hind-siliguri-taka-${w}.woff2`; cpSync(path.join(here, "fonts", n), path.join(out, "fonts", n)); faces += `@font-face { font-family: 'Hind Siliguri'; font-style: normal; font-display: swap; font-weight: ${w}; src: url(../fonts/${n}) format('woff2'); unicode-range: U+09F3; }`; }
// Until the typeface of the text is there, the phone's own letters stand in at the same width and height, so nothing moves when it arrives.
faces += `@font-face { font-family: "Hanken Stand-in"; src: local("Arial"), local("Roboto"), local("Liberation Sans"); size-adjust: 101.2%; ascent-override: 98.8%; descent-override: 29.9%; line-gap-override: 0%; }`;
{ let n = 0; faces = faces.replace(/@font-face\s*\{[^}]*hind-siliguri-bengali[^}]*\}/g, (x) => { n++; return x.replace(/;?\s*\}$/, "; unicode-range: U+0951-0952,U+0964-0965,U+0980-09F2,U+09F4-09FE,U+1CD0-1CF9,U+200C-200D,U+25CC; }"); }); if (n !== 2) throw new Error("The Bangla typeface looks different than before"); }
writeFileSync(path.join(here, ".in.css"), readFileSync(S("app/globals.css"), "utf8").replace('@import "tailwindcss";', `@import "tailwindcss" source(none);\n@source "./src";`));
execFileSync(process.execPath, [path.join(nm, "@tailwindcss/cli/dist/index.mjs"), "-i", ".in.css", "-o", "../site/css/style.css", "--minify"], { cwd: here, stdio: ["ignore", "ignore", "inherit"] }); rmSync(path.join(here, ".in.css"));
writeFileSync(path.join(out, "css/style.css"), `${readFileSync(path.join(nm, "leaflet/dist/leaflet.css"), "utf8").replace(/url\(images[^)]*\)/g, "none").replace(/\s+/g, " ")}\n${faces.replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ")}\n${readFileSync(path.join(out, "css/style.css"), "utf8")}\n@property --clear{syntax:"<length-percentage>";inherits:false;initial-value:0%}#wait{position:fixed;inset:0;z-index:95;overflow:hidden;background:var(--color-blush,#f6e0da)}#wait[data-plain]>*{display:none}
#wait .fog{position:absolute;inset:0;scale:1.2;filter:blur(44px) saturate(1.35);color:var(--color-ink,#211517)}#wait .fog.film{transform-origin:50% 50svh}#wait .fog u{position:absolute;inset:0 0 auto;height:2.2rem}#wait .fog img{display:block}#wait .fog.aurora,#wait .fog.aurora *{animation:none!important}
/* Every page but the homepage: only the soft light of the shop's own colours, no shapes. What then turns clear is the page itself. */#wait .fog.veil,#wait .fog.plain{background:var(--color-white,#fffdfb)}#wait .fog.plain{scale:none;filter:none;background:radial-gradient(90% 60% at 15% 12%,color-mix(in srgb,var(--color-blush,#f6e0da) 75%,var(--color-white,#fffdfb)),transparent 70%),radial-gradient(100% 70% at 85% 75%,var(--color-blush,#f6e0da),transparent 72%),var(--color-white,#fffdfb)}#wait .fog.plain::after{content:"";position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 45%,var(--color-white,#fffdfb),transparent);animation:breathe 1.8s ease-in-out infinite alternate}@keyframes breathe{from{opacity:.1}to{opacity:.85}}#wait .veil>*{pointer-events:none}
#wait.gone{pointer-events:none;opacity:0;transition:opacity .25s ease}
#drop{position:fixed;inset:0;z-index:94;pointer-events:none;overflow:hidden}#drop>s{position:absolute;inset:0;-webkit-backdrop-filter:blur(44px) saturate(1.35);backdrop-filter:blur(44px) saturate(1.35);animation:unblur 1.15s cubic-bezier(.4,0,.2,1) .05s both}@keyframes unblur{to{-webkit-backdrop-filter:blur(0) saturate(1);backdrop-filter:blur(0) saturate(1)}}
.drop-ring{position:absolute;left:50%;top:50%;width:11rem;height:11rem;margin:-5.5rem;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.8),inset 0 0 18px rgb(255 255 255/.5),0 0 0 1px color-mix(in srgb,var(--color-ink,#211517) 10%,transparent);-webkit-mask:radial-gradient(closest-side,#0000 70%,#000 82%,#000);mask:radial-gradient(closest-side,#0000 70%,#000 82%,#000);-webkit-backdrop-filter:blur(3px) brightness(1.12) contrast(1.06);backdrop-filter:blur(3px) brightness(1.12) contrast(1.06);animation:ring-out 1.2s cubic-bezier(.16,.55,.35,1) both}.drop-ring:nth-of-type(2){animation-delay:.1s}.drop-ring:nth-of-type(3){animation-delay:.2s}@keyframes ring-out{0%{transform:scale(0);opacity:0}6%{opacity:1}70%{opacity:.75}100%{transform:scale(11);opacity:0}}
body:has(#wait) .rise,.arrive .rise{animation:none!important}.arrive #main{overflow-x:clip}
/* Phones with little power: pictures that were blurred once, from strong to light, fade away one after the other, under rings of water that are only drawn. */.calm #drop{z-index:96}.calm #drop>s{display:none}.calm #wait.gone{opacity:1;transition:none}.calm #wait .fog{will-change:transform,opacity}.calm .drop-ring{width:44rem;height:44rem;margin:-22rem;animation-name:ring-wide;background:radial-gradient(closest-side,rgb(255 255 255/0) 68%,rgb(255 246 251/.34) 82%,rgb(255 246 251/.5) 98%,rgb(255 255 255/.95) 99%,rgb(255 255 255/.9) 99.6%,rgb(255 255 255/0));box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;-webkit-mask:none;mask:none;will-change:transform}@keyframes ring-wide{0%{transform:scale(0);opacity:0}6%{opacity:1}70%{opacity:.75}100%{transform:scale(2.75);opacity:0}}`);
// ───── pictures: a small copy of each for phones ─────
for (const d of ["products", "scenes"]) { const dir = path.join(out, d); mkdirSync(path.join(dir, "s"), { recursive: true }); for (const f of readdirSync(dir).filter((x) => x.endsWith(".webp") && !existsSync(path.join(dir, "s", x)))) await sharp(path.join(dir, f)).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(dir, "s", f)); }
// ───── one HTML file per page ─────
const D = "Shop Korean skincare and makeup in Bangladesh: serums, toners, sunscreen and more. Order without an account, pay cash on delivery, delivered to every district.";
const PAGES = { index: ["Korean Skincare & Cosmetics in Bangladesh – Korean Tone", D], shop: ["Shop Korean Skincare & Makeup", "Browse Korean serum, toner, cream, sunscreen, face masks and makeup with prices in taka. Cash on delivery and courier delivery to every district in Bangladesh."], product: ["Product"], category: ["Category"], collections: ["Collections", "Korean skincare and makeup by collection: best sellers, new arrivals and complete routines, with prices in taka and delivery across Bangladesh."], brand: ["Brand"], ingredient: ["Ingredient"], cart: ["Your bag"], checkout: ["Checkout"], order: ["Your order"], login: ["Sign in"], register: ["Create an account"], forgot: ["Forgot your password?"], reset: ["Choose a new password"], account: ["Your account"], track: ["Track an order"], about: ["About us", "Korean Tone is a Korean skincare shop in Bangladesh. We choose for humid weather first, pack every parcel by hand and answer every question ourselves."], contact: ["Contact", "Ask Korean Tone about a product, your skin type or an order. Write to us and a person answers, with help choosing Korean skincare in Bangladesh."], journal: ["Journal", "Korean skincare explained simply: how to layer products in humid weather, which ingredient suits which skin, and routines for Bangladesh."], policies: ["Policies"], faq: ["Questions and answers", "Answers about ordering Korean skincare in Bangladesh: delivery time and charge, cash on delivery, returns and following your parcel."], wishlist: ["Wishlist"], compare: ["Compare"], 404: ["Page not found"], admin: ["Admin"] };
/** Plain text and links for search engines and readers without JavaScript. The app replaces it as soon as it starts. */
const L = [["shop.html", "Shop all Korean skincare and makeup"], ["category.html?p=serum", "Korean serums"], ["category.html?p=sunscreen", "Korean sunscreen"], ["category.html?p=toner", "Korean toners"], ["category.html?p=moisturizer", "Moisturisers and creams"], ["category.html?p=face-wash", "Face wash and cleansers"], ["category.html?p=face-mask", "Face masks"], ["category.html?p=makeup", "Korean makeup"], ["collections.html", "Collections"], ["journal.html", "Skincare journal"], ["faq.html", "Questions about delivery and payment"], ["track.html", "Track an order"], ["about.html", "About Korean Tone"], ["contact.html", "Contact"]].map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("");
const plain = (h, t) => `<main class="shell"><h1>${h}</h1><p>${t}</p><ul>${L}</ul></main>`;
const PLAIN = { index: plain("Korean skincare and cosmetics in Bangladesh", `${D} Order without an account and follow your parcel with your phone number.`), shop: plain("Shop Korean skincare and makeup", "Serums, toners, cleansers, creams, sunscreen, masks and makeup, with prices in taka and delivery across Bangladesh."), collections: plain("Korean beauty collections", "Best sellers, new arrivals and routines."), about: plain("About Korean Tone", "Korean skincare chosen for the weather in Bangladesh."), faq: plain("Questions and answers", "Delivery in Dhaka and every other district, cash on delivery, returns and order tracking."), journal: plain("The Korean Tone journal", "How to layer skincare in humid weather, rice water, gua sha and more."), contact: plain("Contact Korean Tone", "Ask about a product, your skin type or an order.") };
const PRIVATE = new Set(["cart", "checkout", "order", "login", "register", "forgot", "reset", "account", "track", "wishlist", "compare", "404", "admin"]), ver = Date.now().toString(36);
// The blurred first picture uses the very classes of the real opening, taken from its source, so both lie exactly on top of each other.
const H = readFileSync(path.join(src, "components/home/Hero.tsx"), "utf8"), take = (re, what) => { const m = re.exec(H); if (!m) throw new Error(`The opening changed: ${what} not found for the blurred first picture`); return m[1]; };
const h1 = take(/<h1 className="([^"]+)"/, "headline"), size = take(/<span aria-hidden className="(shell block text-center[^"]+)"/, "headline size"), rowC = take(/<span key=\{i\} className="([^"]+)"/, "headline row"), left = take(/<span data-l className="([^"]+)"/, "left"), right = take(/<span data-r className="([^"]+)"/, "right"), ring = take(/<span aria-hidden className="(hero-ring[^"]+)"/, "ring"), poster = take(/: src \? <Image[^>]*?className="([^"]+)"/, "picture");
const BOTTLE = `<div class="fog aurora"><span class="${ring}"></span><div class="${h1}"><span class="${size}">${[["THE ART", "OF"], ["KOREAN", "BEAUTY"]].map(([a, b]) => `<span class="${rowC}"><span data-t class="${left}">${a}</span><span data-t class="${right}">${b}</span></span>`).join("")}</span></div><img src="scenes/hero-bottle.webp" alt="A bottle of Korean serum" width="985" height="1000" fetchpriority="high" class="${poster} z-10"><u class="lacquer"></u></div>`;
const FILM = `<div class="fog film strip"><div class="film-stage" style="height:100%;transform-origin:50% 50svh"><div class="film-pic"><picture><source media="(max-width: 599px) and (max-aspect-ratio: 5/4)" srcset="scenes/bloom/tall.webp"><img src="scenes/bloom/wide.webp" alt="A pink peony opening petal by petal: Korean skincare and makeup" style="color:transparent" width="1920" height="1080" fetchpriority="high" class="film-first"></picture></div><div class="film-text shell"><div><div class="film-say"><div class="film-title"><span data-tl class="block">THE ART OF</span><span data-tl class="block italic">KOREAN BEAUTY</span></div><p class="film-body" data-tb>Discover the science of Korean skincare. Experience your most radiant skin.</p><div class="film-go mt-5 flex flex-wrap gap-2.5 md:mt-8 md:gap-3"><span class="btn btn-ink" data-tc>EXPLORE COLLECTION</span><span class="btn btn-line" data-td>SHOP NOW</span></div></div></div></div></div><u class="lacquer"></u></div>`;
const FOG = (n) => (n === "index" ? FILM : `<div class="fog plain"></div>`);
for (const [n, [t, d]] of Object.entries(PAGES)) {
  const admin = n === "admin", name = n === "index" ? t : `${t} – Korean Tone`;
  writeFileSync(path.join(out, `${n}.html`), `<!DOCTYPE html>
<html lang="en">
<head>
${admin ? "" : `<script>/* Order keys and login tokens stay out of the address before anything else reads it. */
window.KT_HUSH = function (h) { try { var u = new URL(h, document.baseURI), q = u.searchParams, k = q.get("key"), n = q.get("number"); if (!k || !n) return h; var a = JSON.parse(localStorage.getItem("kt-keys") || "{}"); delete a[n]; a[n] = k; var l = Object.keys(a); while (l.length > 40) delete a[l.shift()]; localStorage.setItem("kt-keys", JSON.stringify(a)); q.delete("key"); return u.href; } catch (e) { return h; } };
(function () { try { var h = KT_HUSH(location.href); if (h !== location.href) history.replaceState(history.state, "", h); if (/token=|[?&]key=|[?&]code=/.test(location.search + location.hash)) window.KT_SHY = 1; } catch (e) {} })();</script>
<!--google-->
`}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name.replace(/&/g, "&amp;")}</title>
<meta name="description" content="${(d ?? D).replace(/&/g, "&amp;")}">
${PRIVATE.has(n) ? '<meta name="robots" content="noindex">\n' : ""}<meta property="og:title" content="${name.replace(/&/g, "&amp;")}">
<meta property="og:description" content="${(d ?? D).replace(/&/g, "&amp;")}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://koreantone.com/scenes/hero.webp">
<link rel="icon" href="data:,">
<script>/* The icon saved last in the admin wins over the one this page was made with, before the browser shows any. */(function (l) { try { var i = JSON.parse(localStorage.getItem("kt-boot")).settings.brand.icon; if (i && i !== l.dataset.of) { l.removeAttribute("type"); l.removeAttribute("sizes"); l.href = i.replace(/^\\/(?!\\/)/, ""); } } catch (e) {} })(document.querySelector("link[rel=icon]"));</script>
<link rel="manifest" href="manifest.json">
<link rel="preload" as="script"${admin ? "" : ' fetchpriority="low"'} href="js/${admin ? "admin" : "store"}.js?v=${ver}">
${n === "index" ? `<link rel="preload" as="script" fetchpriority="low" href="js/3d.js?v=${ver}">\n` : ""}${admin ? "" : ["hanken-grotesk-latin-wght-normal", "playfair-display-latin-wght-normal", "playfair-display-latin-wght-italic"].map((x) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="fonts/${x}.woff2">\n`).join("")}<link rel="stylesheet" href="css/style.css?v=${ver}">
${admin ? "" : "<!--colours-->\n"}<script>
/* Runs before the first paint: the saved colours and dark mode, so the page never flashes. */
(function () {
  try {
    /* Phones with little power, or one that was seen struggling before, get the lighter opening and photographs instead of 3D. */
    var n = navigator, m = n.deviceMemory, k = n.hardwareConcurrency || 8;
    if (matchMedia("(pointer: coarse)").matches && (localStorage.getItem("kt-lite") === "1" || (m ? m < 6 || k < 6 : k < 3))) document.documentElement.classList.add("lite");
    // The water of the opening is the same on phones and computers. Only a phone that was too slow for it twice, or has next to no memory, gets drawn rings.
    if (matchMedia("(pointer: coarse)").matches && (localStorage.getItem("kt-calm") === "1" || (m ? m < 3 : k < 3))) document.documentElement.classList.add("calm");
    var css = localStorage.getItem("kt-theme-css") || window.KT_CSS, saved = JSON.parse(localStorage.getItem("kt-boot") || "{}"), d = (saved.settings || {}).display || window.KT_DISPLAY || {};
    if (d.loader === "off") window.KT_WAIT = 1;
    if (css) { var s = document.createElement("style"); s.id = "theme"; s.textContent = css; document.head.appendChild(s); }
    var mine = localStorage.getItem("${admin ? "ck:kt_admin_theme" : "ck:kt_theme"}"), t = ${admin ? 'mine || "light"' : '(d.themeToggle !== false && mine) || d.theme || "light"'};
    if (t === "system") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
  } catch (e) {}
})();
</script>
</head>
<body>
<div id="root">${PLAIN[n] ?? ""}</div>
${n === "index" ? `<template id="bottle">${BOTTLE}</template>\n` : ""}<div id="wait" aria-hidden="true">${admin ? "" : FOG(n)}</div>${n === "index" ? `\n<script>/* Someone who comes back further down the page gets the plain blurred page, not the opening picture. */(function (w) { try { var t = performance.getEntriesByType("navigation")[0].type; if (t === "back_forward" && history.state && history.state.y > innerHeight * 0.6) w.innerHTML = '${FOG("shop")}'; } catch (e) {} })(document.getElementById("wait"));</script>` : ""}${admin ? "" : `
<script>
/* What stands on the screen first is this very page, out of focus. Someone who was here before sees their own headline and picture. */
(function (w) { try { if (window.KT_WAIT) { w.dataset.plain = ""; return; } var B = JSON.parse(localStorage.getItem("kt-boot")), c = B.home.filter(function (s) { return s.type === "HERO"; })[0].content; if (c.film === false) w.innerHTML = document.getElementById("bottle").innerHTML; else { var tl = w.querySelectorAll("[data-tl]"), q = c.title.split("\\n"); tl.forEach(function (e, k) { e.textContent = q[k] || ""; }); [["b", c.body], ["c", c.ctaLabel], ["d", c.cta2Label]].forEach(function (x) { var e = w.querySelector("[data-t" + x[0] + "]"); if (x[1]) e.textContent = x[1]; else e.remove(); }); if (!B.settings.site.announcement) { w.querySelector("u").remove(); w.querySelector(".fog").classList.remove("strip"); } return; } var i = w.querySelector("img"), h = w.querySelectorAll("[data-t]"); if (!i) return; if (c.image) i.src = c.image.replace(/^\\/(?!\\/)/, ""); var l = c.title.split("\\n"); h.forEach(function (e, k) { var x = (l[k >> 1] || "").split(" "), n = Math.max(1, x.length - Math.floor(x.length / 2)); e.textContent = (k % 2 ? x.slice(n) : x.slice(0, n)).join(" "); }); } catch (e) {} })(document.getElementById("wait"));
</script>`}
<noscript>Please turn on JavaScript to use this shop.</noscript>
<script src="config.js?v=${ver}"></script>
${admin ? "" : `<script>
/* Asks for the shop's settings while the rest of the page is still loading, which saves a round trip. */
(function (c) { if (c && /^https?:/.test(c.url) && !/YOUR-/.test(c.url + c.key)) window.KT_BOOT = fetch(c.url.replace(/\\/+$/, "") + "/rest/v1/rpc/kt_boot", { method: "POST", headers: { apikey: c.key, "Content-Type": "application/json" }, body: "{}" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); })(window.KT_CONFIG);
</script>
`}<script src="js/${admin ? "admin" : "store"}.js?v=${ver}"></script>
</body>
</html>
`);
}
const SITE = "https://koreantone.com/", OPEN = ["", "shop.html", "collections.html", "about.html", "contact.html", "faq.html", "journal.html", "policies.html?p=shipping", "policies.html?p=returns", "policies.html?p=privacy", "policies.html?p=terms"];
writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${OPEN.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(path.join(out, "c4b81f0a6d2e4f7b9a35d8e17c60b2f9.txt"), "c4b81f0a6d2e4f7b9a35d8e17c60b2f9");
mkdirSync(path.join(out, "qr"), { recursive: true });
writeFileSync(path.join(out, "qr/index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Korean Tone</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6e0da;font:20px Georgia,serif;color:#211517}</style>
</head>
<body>
<p>Korean Tone</p>
<noscript><meta http-equiv="refresh" content="0;url=../index.html"></noscript>
<script src="../config.js"></script>
<script>
/* The address behind the QR code: counts the visit, then opens the homepage. A slow connection never keeps anyone waiting here. */
(function () {
  var gone = false, c = window.KT_CONFIG || {}, v = "";
  function go() { if (!gone) { gone = true; location.replace("../index.html?from=qr"); } }
  try { v = localStorage.getItem("kt-visitor") || ""; if (!v) { v = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 32); localStorage.setItem("kt-visitor", v); } } catch (e) { v = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 32); }
  setTimeout(go, 1500);
  if (!/^https?:/.test(c.url || "")) return go();
  fetch(c.url.replace(/\\/+$/, "") + "/rest/v1/rpc/kt_visit", { method: "POST", keepalive: true, headers: { apikey: c.key, "Content-Type": "application/json" }, body: JSON.stringify({ d: { v: v, path: "/qr", title: "QR code", source: "qr" } }) }).then(go, go);
})();
</script>
</body>
</html>
`);
writeFileSync(path.join(out, "robots.txt"), (() => { const shut = ["admin", "account", "checkout", "cart", "order"].map((n) => `Disallow: /${n}`).join("\n"), bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "Amazonbot", "DuckAssistBot", "MistralAI-User", "Meta-ExternalAgent", "CCBot"]; return `User-agent: *\n${shut}\n\n# AI assistants and their search engines are welcome. What they need to know stands in /llms.txt\n${bots.map((b) => `User-agent: ${b}`).join("\n")}\nAllow: /\n${shut}\n\nSitemap: ${SITE}sitemap.xml\n`; })());
for (const [i, n] of ["store", "admin", "3d", "files", "map"].entries()) console.log(n, `${Math.round(statSync(path.join(out, "js", `${n}.js`)).size / 1024)} KB`, Object.keys(made[i].metafile.inputs).length, "files");
if (process.env.SIZES) for (const m of made.slice(0, 2)) { const o = Object.values(m.metafile.outputs)[0].inputs, g = {}; for (const [k, v] of Object.entries(o)) { const n = k.includes("node_modules") ? k.split("node_modules/").pop().split("/").slice(0, k.includes("node_modules/@") ? 2 : 1).join("/") : k.split("/").slice(0, 3).join("/"); g[n] = (g[n] ?? 0) + v.bytesInOutput; } console.log(Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([a, b]) => `${a} ${Math.round(b / 1024)}`).join(", ")); }
