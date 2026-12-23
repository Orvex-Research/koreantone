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
window.KT = { m: { ${SHARED.map((s, i) => `${JSON.stringify(s)}: m${i}`).join(", ")} }, x: {}, load: (f) => (window.KT.x[f] ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/" + f + ".js"; s.onload = () => ok(window.KT[f]); s.onerror = () => { delete window.KT.x[f]; no(new Error("A part of the page couldn't be loaded.")); }; document.head.append(s); })) };
import ${JSON.stringify(entry)};`;
for (const n of ["store", "admin"]) {
  // The shared table has to exist before the page code runs, so it is its own first import.
  writeFileSync(path.join(here, `.${n}-first.js`), first("./.nothing.js").replace(/\nimport "\.\/\.nothing\.js";/, ""));
  writeFileSync(path.join(here, `.${n}.js`), `import "./.${n}-first.js";\nimport "./src/web/${n}.tsx";`);
}
writeFileSync(path.join(here, ".3d.js"), `import * as HeroScene from "./src/components/three/HeroScene.tsx"; import * as Viewer3D from "./src/components/three/Viewer3D.tsx"; import * as Parcel3D from "./src/components/three/Parcel3D.tsx"; window.KT["3d"] = { HeroScene, Viewer3D, Parcel3D };`);
writeFileSync(path.join(here, ".files.js"), `import * as files from "./src/web/files.ts"; window.KT.files = { files };`);
writeFileSync(path.join(here, ".map.js"), `import * as MapPin from "./src/components/store/MapPin.tsx"; window.KT.map = { MapPin };`);
const made = await Promise.all(["store", "admin", "3d", "files", "map"].map((n) => esbuild.build({ ...common, entryPoints: [path.join(here, `.${n}.js`)], outfile: path.join(out, "js", `${n}.js`), plugins: [lazyLoader, plugin(n)], metafile: true })));
for (const n of ["store-first", "admin-first", "store", "admin", "3d", "files", "map"]) rmSync(path.join(here, `.${n}.js`));
// ───── styles and fonts ─────
mkdirSync(path.join(out, "css"), { recursive: true }); mkdirSync(path.join(out, "fonts"), { recursive: true });
const nm = path.join(here, "node_modules"); let faces = "";
for (const [p, f] of [["@fontsource-variable/hahmlet", "index.css"], ["@fontsource-variable/hanken-grotesk", "index.css"], ["@fontsource/hind-siliguri", "bengali-400.css"], ["@fontsource/hind-siliguri", "bengali-600.css"]]) {
  // Very old browsers' .woff copies are left out.
  const css = readFileSync(path.join(nm, p, f), "utf8").replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, "");
  faces += css.replace(/url\(\.\/files\/([^)]+)\)/g, (_, n) => { cpSync(path.join(nm, p, "files", n), path.join(out, "fonts", n)); return `url(../fonts/${n})`; });
}
writeFileSync(path.join(here, ".in.css"), readFileSync(S("app/globals.css"), "utf8").replace('@import "tailwindcss";', `@import "tailwindcss" source(none);\n@source "./src";`));
execFileSync(process.execPath, [path.join(nm, "@tailwindcss/cli/dist/index.mjs"), "-i", ".in.css", "-o", "../site/css/style.css", "--minify"], { cwd: here, stdio: ["ignore", "ignore", "inherit"] }); rmSync(path.join(here, ".in.css"));
writeFileSync(path.join(out, "css/style.css"), `${readFileSync(path.join(nm, "leaflet/dist/leaflet.css"), "utf8").replace(/url\(images[^)]*\)/g, "none").replace(/\s+/g, " ")}\n${faces.replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ")}\n${readFileSync(path.join(out, "css/style.css"), "utf8")}\n@property --clear{syntax:"<length-percentage>";inherits:false;initial-value:0%}#wait{position:fixed;inset:0;z-index:95;overflow:hidden;background:radial-gradient(60vmax 40vmax at 50% 50%,var(--color-white,#fffdfb),transparent 75%),linear-gradient(165deg,var(--color-blush,#f6e0da),color-mix(in srgb,var(--color-clay,#c9917c) 38%,var(--color-blush,#f6e0da)));}#wait em{position:absolute;inset:auto 0 calc(50% - 7.5rem);text-align:center;font:300 1.5rem/1 var(--font-serif,Georgia,serif);letter-spacing:-.02em;color:var(--color-ink,#211517);animation:wait-name 1s ease both}#wait[data-plain] em{display:none}@keyframes wait-name{from{opacity:0;filter:blur(10px)}}
#wait b,.drop-ring{position:absolute;left:50%;top:50%;width:11rem;height:11rem;margin:-5.5rem;border-radius:50%;box-shadow:inset 0 0 0 2px rgb(255 255 255/.95),inset 0 -6px 22px rgb(255 255 255/.75),inset 0 10px 26px color-mix(in srgb,var(--color-ink,#211517) 13%,transparent),0 0 0 1px color-mix(in srgb,var(--color-ink,#211517) 20%,transparent),0 10px 26px color-mix(in srgb,var(--color-ink,#211517) 18%,transparent)}#wait b{animation:ripple 2.4s cubic-bezier(.12,.6,.35,1) infinite backwards}#wait b:nth-of-type(2){animation-delay:.28s}#wait b:nth-of-type(3){animation-delay:.56s}@keyframes ripple{0%{transform:scale(0);opacity:0}8%{opacity:1}100%{transform:scale(2.6);opacity:0}}
#wait i{position:absolute;left:50%;top:50%;width:13px;height:13px;margin:-6px;border-radius:50% 50% 50% 0;rotate:135deg;background:radial-gradient(circle at 35% 65%,#fff,color-mix(in srgb,var(--color-clay,#c9917c) 55%,#fff));animation:drop-fall 2.4s cubic-bezier(.6,0,.9,.5) infinite}@keyframes drop-fall{0%,72%{translate:0 -46vh;opacity:0}76%{opacity:1}99%{translate:0 0;opacity:1}100%{translate:0 0;opacity:0}}
#wait.gone{pointer-events:none;-webkit-mask:radial-gradient(circle at 50% 50%,#0000 var(--clear),#000 calc(var(--clear) + 26vmax));mask:radial-gradient(circle at 50% 50%,#0000 var(--clear),#000 calc(var(--clear) + 26vmax));animation:wait-open 1.25s cubic-bezier(.3,.1,.3,1) both}#wait.gone>*{opacity:0!important;animation:none!important;transition:opacity .2s}@keyframes wait-open{from{--clear:-26vmax}to{--clear:78vmax}}
#drop{position:fixed;inset:0;z-index:94;pointer-events:none;overflow:hidden}#drop s{position:absolute;inset:0;-webkit-backdrop-filter:blur(26px) saturate(1.25);backdrop-filter:blur(26px) saturate(1.25);animation:unblur 1.55s cubic-bezier(.3,0,.25,1) both}@keyframes unblur{to{-webkit-backdrop-filter:blur(0) saturate(1);backdrop-filter:blur(0) saturate(1)}}.drop-ring{-webkit-mask:radial-gradient(closest-side,#0000 70%,#000 82%,#000);mask:radial-gradient(closest-side,#0000 70%,#000 82%,#000);-webkit-backdrop-filter:blur(3px) brightness(1.14) contrast(1.06);backdrop-filter:blur(3px) brightness(1.14) contrast(1.06);animation:ring-out 1.7s cubic-bezier(.16,.55,.35,1) both}.drop-ring:nth-of-type(2){animation-delay:.16s}.drop-ring:nth-of-type(3){animation-delay:.34s}@keyframes ring-out{0%{transform:scale(0);opacity:1}70%{opacity:.75}100%{transform:scale(11);opacity:0}}
body:has(#wait:not(.gone)) .rise{animation-play-state:paused}.arrive #main{overflow-x:clip}`);
// ───── pictures: a small copy of each for phones ─────
for (const d of ["products", "scenes"]) { const dir = path.join(out, d); mkdirSync(path.join(dir, "s"), { recursive: true }); for (const f of readdirSync(dir).filter((x) => x.endsWith(".webp") && !existsSync(path.join(dir, "s", x)))) await sharp(path.join(dir, f)).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(dir, "s", f)); }
// ───── one HTML file per page ─────
const D = "Shop Korean skincare and makeup in Bangladesh: serums, toners, sunscreen and more. Cash on delivery, bKash and Nagad, delivered to every district.";
const PAGES = { index: ["Korean Skincare & Cosmetics in Bangladesh – Korean Tone", D], shop: ["Shop Korean Skincare & Makeup", "Browse every Korean serum, toner, cream, sunscreen, mask and makeup piece we carry."], product: ["Product"], category: ["Category"], collections: ["Collections", "Korean skincare and makeup collections."], brand: ["Brand"], ingredient: ["Ingredient"], cart: ["Your bag"], checkout: ["Checkout"], order: ["Your order"], login: ["Sign in"], register: ["Create an account"], forgot: ["Forgot your password?"], reset: ["Choose a new password"], account: ["Your account"], track: ["Track an order"], about: ["About us", "The people and the ideas behind Korean Tone."], contact: ["Contact", "Write to us and a person will answer."], journal: ["Journal", "Korean skincare, explained simply."], policies: ["Policies"], faq: ["Questions and answers", "Delivery, payment and returns, answered."], wishlist: ["Wishlist"], compare: ["Compare"], 404: ["Page not found"], admin: ["Admin"] };
/** Plain text and links for search engines and readers without JavaScript. The app replaces it as soon as it starts. */
const L = [["shop.html", "Shop all Korean skincare and makeup"], ["category.html?p=serum", "Korean serums"], ["category.html?p=sunscreen", "Korean sunscreen"], ["category.html?p=toner", "Korean toners"], ["category.html?p=moisturizer", "Moisturisers and creams"], ["category.html?p=face-wash", "Face wash and cleansers"], ["category.html?p=face-mask", "Face masks"], ["category.html?p=makeup", "Korean makeup"], ["collections.html", "Collections"], ["journal.html", "Skincare journal"], ["faq.html", "Questions about delivery and payment"], ["track.html", "Track an order"], ["about.html", "About Korean Tone"], ["contact.html", "Contact"]].map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("");
const plain = (h, t) => `<main class="shell"><h1>${h}</h1><p>${t}</p><ul>${L}</ul></main>`;
const PLAIN = { index: plain("Korean skincare and cosmetics in Bangladesh", `${D} Order without an account and follow your parcel with your phone number.`), shop: plain("Shop Korean skincare and makeup", "Serums, toners, cleansers, creams, sunscreen, masks and makeup, with prices in taka and delivery across Bangladesh."), collections: plain("Korean beauty collections", "Best sellers, new arrivals and routines."), about: plain("About Korean Tone", "Korean skincare chosen for the weather in Bangladesh."), faq: plain("Questions and answers", "Delivery in Dhaka and every other district, cash on delivery, bKash and Nagad, returns and order tracking."), journal: plain("The Korean Tone journal", "How to layer skincare in humid weather, rice water, gua sha and more."), contact: plain("Contact Korean Tone", "Ask about a product, your skin type or an order.") };
const PRIVATE = new Set(["cart", "checkout", "order", "login", "register", "forgot", "reset", "account", "track", "wishlist", "compare", "404", "admin"]), ver = Date.now().toString(36);
for (const [n, [t, d]] of Object.entries(PAGES)) {
  const admin = n === "admin", name = n === "index" ? t : `${t} – Korean Tone`;
  writeFileSync(path.join(out, `${n}.html`), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name.replace(/&/g, "&amp;")}</title>
<meta name="description" content="${(d ?? D).replace(/&/g, "&amp;")}">
${PRIVATE.has(n) ? '<meta name="robots" content="noindex">\n' : ""}<meta property="og:title" content="${name.replace(/&/g, "&amp;")}">
<meta property="og:description" content="${(d ?? D).replace(/&/g, "&amp;")}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://koreantone.com/scenes/hero.webp">
<link rel="icon" href="icons/icon-48.png">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="manifest" href="manifest.json">
<link rel="preload" as="script" href="js/${admin ? "admin" : "store"}.js?v=${ver}">
${n === "index" ? `<link rel="preload" as="script" fetchpriority="low" href="js/3d.js">\n` : ""}<link rel="stylesheet" href="css/style.css?v=${ver}">
<script>
/* Runs before the first paint: the saved colours and dark mode, so the page never flashes. */
(function () {
  try {
    var css = localStorage.getItem("kt-theme-css"), saved = JSON.parse(localStorage.getItem("kt-boot") || "{}"), d = (saved.settings || {}).display || {};
    if (((saved.settings || {}).site || {}).name || d.loader === "off") window.KT_WAIT = { name: saved.settings.site && saved.settings.site.name, off: d.loader === "off" };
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
<div id="wait" aria-hidden="true"><b></b><b></b><b></b><i></i><em>Korean Tone</em></div>
<script>(function (w, k) { if (!k) return; if (k.name) w.querySelector("em").textContent = k.name; if (k.off) w.dataset.plain = ""; })(document.getElementById("wait"), window.KT_WAIT);</script>
<noscript>Please turn on JavaScript to use this shop.</noscript>
<script src="config.js"></script>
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
writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nDisallow: /admin.html\nDisallow: /account.html\nDisallow: /checkout.html\nDisallow: /cart.html\nDisallow: /order.html\n\nSitemap: ${SITE}sitemap.xml\n`);
for (const [i, n] of ["store", "admin", "3d", "files", "map"].entries()) console.log(n, `${Math.round(statSync(path.join(out, "js", `${n}.js`)).size / 1024)} KB`, Object.keys(made[i].metafile.inputs).length, "files");
if (process.env.SIZES) for (const m of made.slice(0, 2)) { const o = Object.values(m.metafile.outputs)[0].inputs, g = {}; for (const [k, v] of Object.entries(o)) { const n = k.includes("node_modules") ? k.split("node_modules/").pop().split("/").slice(0, k.includes("node_modules/@") ? 2 : 1).join("/") : k.split("/").slice(0, 3).join("/"); g[n] = (g[n] ?? 0) + v.bytesInOutput; } console.log(Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([a, b]) => `${a} ${Math.round(b / 1024)}`).join(", ")); }
