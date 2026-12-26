/** Browser tests: shopping, Facebook Pixel, the whole admin, and every page at five screen sizes, against real Supabase services. */
import assert from "node:assert/strict"; import { mkdirSync } from "node:fs"; import { createRequire } from "node:module"; import path from "node:path";
import { keys, ok, owner, sql, U } from "./kit.mjs"; import { startMocks } from "./mock.mjs";
const SHARP = createRequire(process.env.KT_NODE ?? path.resolve(import.meta.dirname, "../../korean-tone/package.json"))("sharp"), req = createRequire(import.meta.url), { PrismaClient } = createRequire(process.env.KT_NODE ?? path.resolve(import.meta.dirname, "../../korean-tone/package.json"))("@prisma/client");
const { chromium } = req("playwright");
const only = process.argv[2], SHOTS = process.env.SHOTS, base = "http://127.0.0.1:8090"; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const stopMocks = only === "pages" ? () => {} : startMocks(4100, 4125), db = new PrismaClient({ datasourceUrl: "postgresql://postgres:postgres@127.0.0.1:54322/postgres" });
/** /product/x as the file that shows it */
const at = (l) => { const u = new URL(l, "http://x"), [a, ...r] = u.pathname.split("/").filter(Boolean), q = new URLSearchParams(); if (r.length) q.set(a === "order" ? "number" : "p", (a === "admin" ? "/" : "") + r.map(decodeURIComponent).join("/")); u.searchParams.forEach((v, k) => q.append(k, v)); return `${base}/${a ?? "index"}.html${q.size ? `?${q}` : ""}${u.hash}`; };
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let pass = 0; const failed = [], t = async (n, f) => { try { await f(); pass++; console.log(`  ok    ${n}`); } catch (e) { failed.push(n); console.log(`  FAIL  ${n}\n        ${String(e.message).split("\n").slice(0, 8).join("\n        ")}`); } };

const boss = await owner(); sql(`delete from "RateLimit"; delete from "Block"`);
const admin = async (_u, _m, { key, value }) => { const now = (await db.setting.findUnique({ where: { key } }))?.value ?? {}; ok(await boss.rpc("kt_save_setting", { k: key, v: { ...now, ...value } })); };
const session = async () => { const r = await fetch(`${U}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: keys.anon, "Content-Type": "application/json" }, body: JSON.stringify({ email: "owner@example.com", password: "owner-password-1" }) }); return JSON.stringify(await r.json()); };
const asOwner = async (c) => c.addInitScript((v) => { if (!localStorage.getItem("kt-admin")) localStorage.setItem("kt-admin", v); }, await session());
/** What a new visitor reads on a page once it has loaded. */
const seen = async (l) => { const v = await visitor(); await v.p.goto(at(l)); await v.p.locator("footer, main").first().waitFor(); await v.p.locator("#wait, #drop").first().waitFor({ state: "detached" }).catch(() => {}); await v.p.waitForTimeout(1200); await v.p.waitForFunction(() => !document.querySelector("[data-later]"), null, { timeout: 9000 }); const t = await v.p.content(); await v.c.close(); return { text: t }; };
await admin("/api/admin/settings", "PUT", { key: "tracking", value: { metaPixelId: "1234567890123456", metaTestCode: "" } });
await admin("/api/admin/settings", "PUT", { key: "popup", value: { on: false } }); await admin("/api/admin/settings", "PUT", { key: "alerts", value: { ask: false } });
/** Replaces Meta's script with one that records what the real one would receive. Nothing leaves this machine. */
const STUB = `(()=>{const f=window.fbq,q=f.queue.slice();f.callMethod=function(){window.__pixel(JSON.stringify([...arguments]))};q.forEach(a=>f.callMethod(...a))})()`;
async function visitor(opts = {}) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts }), events = [], errors = [];
  const ip = `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`; await c.route(`${U}/**`, (r) => r.continue({ headers: { ...r.request().headers(), "x-test-ip": ip } }));
  await c.addInitScript(() => localStorage.setItem("kt-3d", "on"));
  await c.route("https://www.facebook.com/**", (r) => r.abort());
  await c.exposeFunction("__pixel", (x) => events.push(JSON.parse(x)));
  await c.route("https://connect.facebook.net/**", (r) => r.fulfill({ contentType: "text/javascript", body: STUB }));
  const p = await c.newPage(); p.setDefaultTimeout(12000);
  p.on("console", (m) => { if (m.type() === "error" && !/status of 4(00|04|01|22)/.test(m.text())) errors.push(`${p.url()} ${m.text().slice(0, 220)}`); }); p.on("pageerror", (e) => errors.push(`${p.url()} ${e.message}`));
  return { c, p, events, errors, has: async (name) => { for (let i = 0; i < 60; i++) { const e = events.find((x) => x[0] === "track" && x[1] === name); if (e) return e; await p.waitForTimeout(100); } throw new Error(`No ${name} event. Got: ${events.map((x) => x[1]).join()}`); } };
}

async function journey(label, opts) {
  const v = await visitor(opts), { p } = v, prod = await db.product.findFirst({ where: { slug: { not: "" }, variants: { every: { inventory: { quantity: { gt: 8 } } } } }, orderBy: { price: "asc" }, include: { variants: true } });
  await t(`${label}: Pixel starts with the right ID and one PageView`, async () => { await p.goto(at(`/shop`)); await v.has("PageView"); assert.deepEqual(v.events.find((e) => e[0] === "init").slice(0, 2), ["init", "1234567890123456"]); assert.ok(v.events.some((e) => e[0] === "set" && e[1] === "autoConfig" && e[2] === false)); await p.waitForTimeout(500); assert.equal(v.events.filter((e) => e[1] === "PageView").length, 1); });
  await t(`${label}: product view and client-side PageView`, async () => { await p.locator(`main a[href="product.html?p=${prod.slug}"]`).first().or(p.locator('main a[href^="product.html"]').first()).first().click(); await p.waitForURL(/product\.html/); const e = await v.has("ViewContent"); assert.equal(e[2].currency, "BDT"); assert.ok(e[2].value > 0 && e[2].content_ids.length); assert.equal(v.events.filter((x) => x[1] === "PageView").length, 2); });
  await t(`${label}: wishlist, add to bag, coupon, remove`, async () => {
    await p.goto(at(`/product/${prod.slug}`)); await p.getByRole("button", { name: /wishlist|save/i }).first().click(); await v.has("AddToWishlist");
    await p.locator("main").getByRole("button", { name: /add to bag/i }).first().click(); const e = await v.has("AddToCart"); assert.ok(e[2].value > 0); await p.keyboard.press("Escape");
    await p.goto(at(`/cart`)); await p.getByRole("textbox", { name: /code/i }).fill("welcome10"); await p.getByRole("button", { name: /apply/i }).click(); await p.getByText(/WELCOME10/).first().waitFor();
  });
  await t(`${label}: checkout shows field errors, then places the order`, async () => {
    await p.goto(at(`/checkout`)); await v.has("InitiateCheckout"); const go = p.getByRole("button", { name: "Place order" }); await go.click(); await p.getByText("Name is required").first().waitFor();
    for (const [k, x] of [["Full name", "Rafi Karim"], ["Phone number", opts ? "01912345679" : "01912345678"], ["Email", `${label}@example.com`], ["Address", "Road 3"], ["City or thana", "Uttara"]]) await p.getByLabel(k).first().fill(x);
    await p.getByLabel("District").selectOption("Dhaka"); await p.waitForTimeout(700); await go.click(); await p.waitForURL(/order\.html/, { timeout: 15000 }); await p.getByRole("heading", { name: "Thank you" }).waitFor();
    const e = await v.has("Purchase"), o = await db.order.findFirst({ where: { email: `${label}@example.com` } }); assert.equal(e[2].value, o.total); assert.equal(e[3].eventID, `purchase-${o.number}`); assert.ok(o.discount > 0);
    await p.reload(); await p.waitForTimeout(1500); assert.equal(v.events.filter((x) => x[1] === "Purchase").length, 1, "Purchase fired again on reload"); if (SHOTS) await p.screenshot({ path: `${SHOTS}/${label}-order.png`, fullPage: true });
  });
  await t(`${label}: search and register events`, async () => { await p.goto(at(`/shop`)); await p.getByRole("button", { name: /^search/i }).first().click(); await p.getByRole("dialog").getByRole("searchbox").or(p.getByRole("dialog").locator("input")).first().fill("ginseng"); await p.keyboard.press("Enter"); assert.equal((await v.has("Search"))[2].search_string, "ginseng"); await p.goto(at(`/register`)); await p.getByLabel("Name").fill("Rafi"); await p.getByLabel("Email").first().fill(`${label}-r@example.com`); await p.getByLabel("Password").first().fill("glass-skin-22"); await p.locator("main form").getByRole("button", { name: /create/i }).click(); await v.has("CompleteRegistration"); });
  await t(`${label}: no console errors`, async () => assert.deepEqual(v.errors, []));
  await v.c.close();
}

async function staff(label, opts) {
  const v = await visitor(opts), { p, c } = v, sharp = SHARP, shot = await sharp({ create: { width: 400, height: 500, channels: 3, background: "#c99a83" } }).png().toBuffer();
  const saved = async (text) => p.getByText(text).last().waitFor({ timeout: 8000 });
  p.on("dialog", (d) => d.accept());
  await t(`${label} admin: signs in`, async () => { await p.goto(at(`/admin`)); await p.waitForURL(/admin\.html\?p=\/login/); await p.getByLabel("Email").fill("owner@example.com"); await p.getByLabel("Password").first().fill("owner-password-1"); await p.getByRole("button", { name: "Sign in" }).click(); await p.getByRole("heading", { name: /Good to see you/ }).waitFor(); });
  await t(`${label} admin: creates a product with an uploaded image`, async () => {
    await p.goto(at(`/admin/products/new`)); await p.getByRole("button", { name: "Save product" }).click(); await p.getByText(/check the highlighted/).first().waitFor();
    await p.getByLabel(/^Name/).first().fill(`Moon Cream ${label}`); assert.equal(await p.getByLabel(/^Web address/).inputValue(), `moon-cream-${label}`);
    await p.getByLabel(/^SKU/).fill(`MOON-${label}`); await p.getByLabel(/^Opening stock/).fill("7"); await p.getByLabel(/^Price \(/).fill("1800"); await p.getByLabel(/^Brand/).selectOption({ index: 1 }); await p.getByLabel(/^Categories/).selectOption({ label: "Moisturizer" });
    await p.getByRole("button", { name: "Add images" }).click(); await p.getByRole("dialog").locator("input[type=file]").setInputFiles({ name: "moon.png", mimeType: "image/png", buffer: shot });
    await saved("1 file uploaded"); await p.getByRole("dialog").getByRole("button", { name: "Add 1" }).click(); // an upload is selected by itself
    await p.getByRole("switch", { name: "Published" }).click(); await p.getByRole("button", { name: "Save product" }).click(); await p.waitForURL(/products\/(?!new)/); await p.goto(at(`/product/moon-cream-${label}`)); await p.getByRole("heading", { level: 1, name: /Moon Cream/ }).waitFor();
  });
  await t(`${label} admin: edits, hides and reorders homepage sections`, async () => {
    await p.goto(at(`/admin/homepage`)); await p.locator("li").filter({ hasText: "Hero" }).getByRole("button", { name: "Edit" }).click(); const d = p.getByRole("dialog"); await d.getByLabel(/^Subheadline/).fill(`Hello from ${label}`); await d.getByRole("button", { name: "Save section" }).click(); await saved("Section saved"); assert.match((await seen("/")).text, new RegExp(`Hello from ${label}`));
    const had = await p.getByRole("switch").count(); await p.getByRole("button", { name: "Add section" }).click(); await p.getByRole("dialog").getByRole("button").nth(2).click(); await p.getByRole("dialog").getByRole("button", { name: "Save section" }).click(); await saved("Section saved");
    await p.getByRole("switch").nth(had).click(); await saved("Section hidden");
    const first = (await db.homepageSection.findFirst({ orderBy: { sort: "asc" } })).id, grip = p.locator("li span.cursor-grab"); if (!opts?.hasTouch) { await grip.nth(0).scrollIntoViewIfNeeded(); const a = await grip.nth(0).boundingBox(), b = await grip.nth(1).boundingBox(); await p.mouse.move(a.x + 10, a.y + 10); await p.mouse.down(); await p.mouse.move(a.x + 10, b.y + 30, { steps: 12 }); await p.mouse.up(); await saved("Order saved"); assert.notEqual((await db.homepageSection.findFirst({ orderBy: { sort: "asc" } })).id, first); }
  });
  await t(`${label} admin: order confirmed, tracking saved, cash recorded, note added`, async () => { const o = await db.order.findFirst({ where: { email: `${label}@example.com` } }); await p.goto(at(`/admin/orders/${o.id}`)); await p.getByRole("button", { name: "Confirm order" }).click(); await saved("Order confirmed"); await p.getByLabel(/^Courier$/).fill("Steadfast"); await p.getByLabel(/^Tracking number/).fill("SF-9"); await p.getByRole("button", { name: "Save tracking" }).click(); await saved("Tracking saved"); await p.getByLabel(/^Courier statement/).fill("S-1"); await p.getByRole("button", { name: "Record cash received" }).click(); await saved("Cash recorded"); await p.getByLabel("Internal note").fill("Call first"); await p.getByRole("button", { name: "Add note" }).click(); await saved("Note added"); const now = await db.order.findUnique({ where: { id: o.id } }); assert.equal(now.paymentStatus, "PAID"); assert.equal(now.trackingNumber, "SF-9"); });
  await t(`${label} admin: coupon, stock, setting and review`, async () => {
    await p.goto(at(`/admin/coupons`)); await p.getByRole("button", { name: "Add coupon" }).click(); const d = p.getByRole("dialog"); await d.getByLabel(/^Code/).fill(`ui${label}`); await d.getByRole("button", { name: /^Save/ }).click(); await p.getByText(`UI${label.toUpperCase()}`).first().waitFor();
    await p.goto(at(`/admin/inventory?q=MOON-${label}`)); await p.getByLabel("Adjust stock by").first().fill("5"); await p.getByRole("button", { name: "Save" }).first().click(); await saved("Stock updated"); assert.equal((await db.productVariant.findUnique({ where: { sku: `MOON-${label.toUpperCase()}` }, include: { inventory: true } })).inventory.quantity, 12);
    await p.goto(at(`/admin/settings`)); await p.getByLabel(/^Announcement/).fill(`Eid offer ${label}`); await p.locator("form").first().getByRole("button", { name: /^Save/ }).click(); await p.waitForTimeout(900); assert.match((await seen("/shop")).text, new RegExp(`Eid offer ${label}`));
    await p.goto(at(`/admin/reviews?status=APPROVED`)); await p.getByRole("button", { name: "Reject" }).first().click(); await saved("Review rejected");
    await p.goto(at(`/admin/products/new`)); await p.getByRole("button", { name: "Preview" }).click(); await p.locator("canvas").waitFor();
  });
  await t(`${label} admin: 3D studio builds a model, places a marker and shows it in the hero`, async () => {
    await p.goto(at(`/admin/studio/new`)); await p.getByLabel(/^Name/).fill(`Jar ${label}`); await p.getByLabel(/built-in shape/).selectOption("jar"); await p.locator("canvas").first().waitFor(); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: "Add marker" }).click(); const box = await p.getByRole("img", { name: /Interactive 3D/ }).boundingBox(); await p.getByRole("img", { name: /Interactive 3D/ }).click({ position: { x: box.width / 2, y: box.height * 0.52 } }); await p.getByLabel("Marker 1 title").fill("Gold lid");
    await p.getByRole("switch", { name: "Homepage hero" }).click(); if (SHOTS) await p.screenshot({ path: `${SHOTS}/${label}-studio.png`, fullPage: true }); await p.getByRole("button", { name: "Save model" }).click(); await p.waitForURL(/studio\/(?!new)/, { timeout: 20000 });
    const m = await db.model3D.findFirst({ where: { name: `Jar ${label}` } }); assert.ok(m.poster, "a poster was photographed"); assert.equal(m.spots[0].title, "Gold lid"); const im = await sharp(Buffer.from(await (await fetch(m.poster)).arrayBuffer())).stats(); assert.ok(!im.isOpaque && im.channels[3].mean > 5, "poster shows the model on a clear background");
    assert.ok((await seen("/")).text.includes(m.poster)); await p.goto(at("/")); await p.locator("#drop, #wait").first().waitFor({ state: "detached" }).catch(() => {}); await p.waitForFunction(() => !document.querySelector("[data-later]"), null, { timeout: 9000 }); await p.locator("[data-foot]").first().evaluate((e) => e.closest("section").scrollIntoView({ block: "start", behavior: "instant" })); /* built only where it can be seen */ await p.locator("section canvas").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(1500); if (SHOTS) await p.screenshot({ path: `${SHOTS}/${label}-hero-own.png` });
  });
  await t(`${label} admin: logo and colours change with a live preview`, async () => {
    const logo = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="120"><circle cx="60" cy="60" r="50" fill="#8c2f45"/><rect x="140" y="35" width="440" height="50" fill="#8c2f45"/></svg>')).png().toBuffer();
    await p.goto(at(`/admin/appearance`)); await p.getByRole("group", { name: "Logo", exact: true }).getByRole("button", { name: "Choose" }).or(p.getByRole("group", { name: "Logo", exact: true }).getByRole("button", { name: "Change" })).first().click(); await p.getByRole("dialog").locator("input[type=file]").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logo }); await p.getByRole("dialog").waitFor({ state: "hidden" });
    await p.getByRole("button", { name: /Camellia/ }).click(); if (SHOTS) await p.screenshot({ path: `${SHOTS}/${label}-appearance.png`, fullPage: true }); await p.getByRole("button", { name: "Save logo and colours" }).click(); await saved("Logo and colours saved");
    await p.goto(at(`/shop`)); const img = p.locator("header img").first(); await img.waitFor(); assert.ok(await img.evaluate((i) => i.complete && i.naturalWidth > 0)); assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-blush").trim()), "#f8dfe1"); if (SHOTS) await p.screenshot({ path: `${SHOTS}/${label}-shop-logo.png` });
    await db.setting.delete({ where: { key: "brand" } }); await admin("/api/admin/settings", "PUT", { key: "brand", value: {} });
  });
  await t(`${label} admin: menu link and button text`, async () => {
    await p.goto(at(`/admin/pages`)); const f = p.locator("section").filter({ has: p.getByRole("heading", { name: "Header menu" }) }); await f.getByLabel("Text 2", { exact: true }).fill(`Dokan ${label}`); await f.getByRole("button", { name: "Save", exact: true }).click(); await saved("Settings saved"); assert.match((await seen("/about")).text, new RegExp(`Dokan ${label}`));
    await f.getByRole("button", { name: "Add link" }).click(); await f.getByRole("button", { name: "Save", exact: true }).click(); await f.getByText("Text is required").first().waitFor(); await f.getByRole("button", { name: "Remove link 8" }).click(); await f.getByLabel("Text 2", { exact: true }).fill("Shop"); await f.getByRole("button", { name: "Save", exact: true }).click(); await p.waitForTimeout(600);
  });
  await t(`${label} admin: no console errors`, async () => assert.deepEqual(v.errors, []));
  await c.close();
}

/** What the owner and shopper of version 3 see: poster, opening screen, language, dark mode, location, battery, ringing, control. */
async function extras() {
  const v = await visitor({ geolocation: { latitude: 23.75, longitude: 90.37 }, permissions: ["geolocation"] }), { p } = v, prod = await db.product.findFirst({ where: { slug: "camellia-cleansing-milk" }, include: { variants: true } }); p.on("dialog", (d) => d.accept());
  await p.addInitScript(() => { navigator.getBattery = async () => ({ level: 0.63, charging: true }); });
  await t("opening screen fades by itself, then the offer poster opens and stays closed for the day", async () => { await admin("/api/admin/settings", "PUT", { key: "popup", value: { on: true, delay: 1, often: "day", image: "/scenes/ritual.webp" } }); await p.goto(at("/"), { waitUntil: "commit" }); await p.locator("#wait").waitFor({ state: "attached" }); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-cover.png` }); await p.locator("#wait").waitFor({ state: "detached" }); const d = p.getByRole("dialog"); await d.getByText("WELCOME10").waitFor(); await p.waitForTimeout(700); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-popup.png` }); await p.keyboard.press("Escape"); await d.waitFor({ state: "hidden" }); await p.reload(); await p.waitForTimeout(2500); assert.equal(await p.getByRole("dialog").count(), 0); await admin("/api/admin/settings", "PUT", { key: "popup", value: { on: false } }); });
  await t("language and dark mode switch and are remembered", async () => { await p.goto(at(`/shop`)); await p.getByRole("button", { name: /dark/i }).first().click(); await p.waitForFunction(() => document.documentElement.dataset.theme === "dark"); await p.reload(); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "dark"); await p.getByLabel(/language/i).first().selectOption("bn"); await p.waitForFunction(() => document.documentElement.lang === "bn"); await p.getByRole("link", { name: "হোম" }).first().waitFor(); await p.getByLabel(/ভাষা/).first().selectOption("en"); await p.waitForFunction(() => document.documentElement.lang === "en"); await p.getByRole("button", { name: /light/i }).first().click(); });
  await t("slider moves by arrow, dot and drag; video plays", async () => {
    await p.goto(at("/")); await p.locator("#drop").waitFor({ state: "attached" }); await p.locator("#drop").waitFor({ state: "detached" }); const s = p.locator('section[aria-roledescription="carousel"]').first(); await s.scrollIntoViewIfNeeded(); const on = () => s.locator('[aria-roledescription="slide"][aria-hidden="false"]').getAttribute("aria-label"); await p.waitForTimeout(500);
    const a = await on(); await s.getByRole("button", { name: /next/i }).click(); assert.notEqual(await on(), a); await s.getByRole("button", { name: "1 of 3" }).click(); assert.equal(await on(), "1 of 3"); await p.waitForTimeout(1100);
    const b = await s.locator('[aria-roledescription="slide"][aria-hidden="false"]').boundingBox(); await p.mouse.move(b.x + b.width * 0.7, b.y + 90); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.2, b.y + 95, { steps: 8 }); await p.mouse.up(); assert.equal(await on(), "2 of 3"); assert.equal(new URL(p.url()).pathname, "/index.html");
    const vid = p.locator("video").first(); await vid.scrollIntoViewIfNeeded(); await p.getByRole("button", { name: /Pause video|Play video/ }).waitFor(); assert.ok(await vid.getAttribute("poster"));
  });
  await t("checkout asks for the place, fills the address and sends battery level", async () => {
    await p.goto(at(`/product/${prod.slug}`)); await p.locator("main").getByRole("button", { name: /add to bag/i }).first().click(); await v.has("AddToCart"); await p.goto(at(`/checkout`)); await p.getByText("Do you want delivery to the place you are in right now?").waitFor(); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-checkout.png` });
    await p.getByRole("button", { name: "Yes, use my location" }).click(); await p.getByText("Location attached to this order").waitFor(); assert.match(await p.getByLabel("Address", { exact: true }).inputValue(), /Road 27/); assert.equal(await p.getByLabel("District").inputValue(), "Dhaka");
    await p.getByLabel("Full name").fill("Sumi Akter"); await p.getByLabel("Phone number").fill("01755555555"); await p.waitForTimeout(700); await p.getByRole("button", { name: "Place order" }).click(); await p.waitForURL(/order\.html/, { timeout: 15000 });
    const o = await db.order.findFirst({ where: { phone: "01755555555" } }); assert.equal(o.email, ""); assert.equal(o.lat, 23.75); assert.equal(o.device.battery, 63);
  });
  await t("admin rings for a new order, writes to the customer and builds the courier link", async () => {
    await asOwner(v.c); const o = await db.order.findFirst({ where: { phone: "01755555555" } });
    await p.goto(at(`/admin`)); await p.waitForTimeout(1500); await db.notification.create({ data: { type: "ORDER", title: "New order KT-TEST", body: "Sumi", href: `/admin/orders/${o.id}` } }); await p.getByText("New order KT-TEST").first().waitFor({ timeout: 16000 }); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-ring.png` }); await p.getByRole("alert").getByRole("button", { name: "Open" }).click(); await p.waitForURL((u) => u.href.includes(`/orders/${o.id}`));
    await p.getByRole("button", { name: "Confirm order" }).click(); await p.getByText("Order confirmed").last().waitFor(); await p.getByLabel(/^Courier$/).fill("Steadfast"); await p.getByLabel(/^Tracking number/).fill("SF77"); assert.equal(await p.getByLabel(/^Tracking link/).inputValue(), "https://steadfast.com.bd/t/SF77"); await p.getByRole("button", { name: "Save tracking" }).click(); await p.getByText("Tracking saved").last().waitFor();
    await p.getByRole("textbox", { name: "Message to the customer" }).fill("Out for delivery tomorrow."); await p.getByRole("button", { name: "Send message" }).click(); await p.getByText("Message sent").last().waitFor(); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-order-admin.png`, fullPage: true });
    await p.goto(at(`/track`)); await p.getByLabel(/^Phone number/).fill("01755555555"); await p.getByRole("button", { name: "Find order" }).click(); const link = p.getByRole("link", { name: "Follow parcel" }); await link.waitFor(); assert.equal(await link.getAttribute("href"), "https://steadfast.com.bd/t/SF77"); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-track.png`, fullPage: true });
    await p.goto(at(`/order/${o.number}?key=${o.accessToken}`)); await p.getByText("Out for delivery tomorrow.").waitFor(); if (SHOTS) await p.screenshot({ path: `${SHOTS}/x-order.png`, fullPage: true });
  });
  await t("admin blocks an IP, replaces a photo, adds a translation and deletes orders in bulk", async () => {
    await p.goto(at(`/admin/security`)); await p.getByLabel(/^IP address/).fill("10.77.7.7"); await p.getByRole("button", { name: "Block", exact: true }).click(); await p.getByRole("button", { name: "Unblock" }).first().click(); await p.getByText("Nobody is blocked.").waitFor();
    await p.goto(at(`/admin/media`)); await p.getByRole("button", { name: "Remove noir" }).click(); await p.getByText("Photo removed").last().waitFor(); assert.doesNotMatch((await seen("/")).text, /scenes\/noir/);
    await p.goto(at(`/admin/display`)); await p.getByLabel("Search the words").fill("Our own sentence"); await p.getByRole("button", { name: "Add this English text" }).click(); await p.getByLabel(/^Bangla for Our own/).fill("নিজের কথা"); await p.getByRole("button", { name: "Save translations" }).click(); await p.getByText("Translations saved").last().waitFor();
    await p.goto(at(`/admin/orders?q=01755555555`)); await p.getByLabel(/^Select KT/).first().check(); await p.getByRole("button", { name: "Delete", exact: true }).click(); await p.getByText(/^1 deleted/).last().waitFor(); assert.equal(await db.order.count({ where: { phone: "01755555555" } }), 0);
  });
  await t("new screens: no console errors", async () => assert.deepEqual(v.errors, []));
  await v.c.close();
}

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const sizes = { phone, small: { ...phone, viewport: { width: 344, height: 740 } }, tablet: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } }, desktop: { viewport: { width: 1728, height: 1000 } } };
const p0 = await db.product.findFirst(), post = await db.blogPost.findFirst();
const store = ["/", "/shop", "/category/serum", "/collections", `/product/${p0.slug}`, "/cart", "/checkout", "/login", "/register", "/forgot", "/track", "/about", "/contact", "/journal", `/journal/${post.slug}`, "/policies/returns", "/faq", "/brand/dalbit", "/ingredient/ginseng", "/wishlist", "/compare", "/nope"];
async function crawl(name) {
  const v = await visitor({ ...sizes[name], reducedMotion: name === "laptop" ? "reduce" : "no-preference" }), { p, c } = v, wide = [], small = [];
  await c.addInitScript((id) => { if (!localStorage.getItem("korean-tone")) localStorage.setItem("korean-tone", JSON.stringify({ state: { lines: [{ variantId: id, quantity: 2 }], coupon: "", wish: [], compare: [] }, version: 0 })); }, (await db.productVariant.findFirst({ where: { productId: p0.id } })).id);
  await asOwner(c);
  const o = await db.order.findFirst(), adm = ["", "/analytics", "/orders", o && `/orders/${o.id}`, "/customers", "/products", `/products/${p0.id}`, "/categories", "/coupons", "/reviews", "/inventory", "/homepage", "/studio", "/studio/new", "/pages", "/tracking", "/appearance", "/banners", "/posts", "/media", "/settings", "/payments", "/shipping", "/seo", "/staff", "/roles", "/visitors", "/security", "/offers", "/checkout", "/display", "/logs", "/notifications", "/profile"].filter((x) => typeof x === "string").map((x) => `/admin${x}`);
  for (const u of [...store, ...adm]) {
    await p.goto(at(u), { waitUntil: "load" }); await p.locator("h1").first().waitFor({ state: "attached" }).catch(() => {}); await p.waitForTimeout(u === "/" || u.startsWith("/product/") ? 900 : 250);
    const m = await p.evaluate(() => { const w = document.documentElement.clientWidth; return { over: document.documentElement.scrollWidth - w, h1: [...document.querySelectorAll("h1")].filter((e) => !e.closest("#wait")).length, alt: [...document.images].filter((i) => !i.hasAttribute("alt")).length, noname: [...document.querySelectorAll("button,a[href]")].filter((b) => b.offsetParent && !b.closest('[aria-hidden=true]') && !b.closest('details:not([open])') && !(b.textContent || "").trim() && !b.getAttribute("aria-label") && !b.querySelector("img[alt]:not([alt=''])")).map((b) => b.outerHTML.slice(0, 120)) }; });
    if (m.over > 0) wide.push(`${u} +${m.over}px`); if (m.alt || m.noname.length || m.h1 !== 1) small.push(`${u} h1=${m.h1} ${m.alt} ${m.noname}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}${u.replace(p0.id, "id").replace(o?.id ?? "-", "id").replace(/\W+/g, "_")}.png` });
  }
  await t(`${name}: no sideways scrolling on ${store.length + adm.length} pages`, async () => assert.deepEqual(wide, []));
  await t(`${name}: headings, image text and control names`, async () => assert.deepEqual(small, []));
  await t(`${name}: no console errors`, async () => assert.deepEqual(v.errors, []));
  await c.close();
}
/** The shopping journeys open on the 3D bottle, the page checks on the flower film. */
sql(`update "HomepageSections" set content = content || '{"film": ${only === "pages"}}' where type='HERO'`);
if (only !== "pages") { await Promise.all([journey("desktop").then(() => staff("desktop")), journey("mobile", phone)]); await staff("mobile", phone); await extras(); }
else if (!(await db.order.count())) { const v = await db.productVariant.findFirst({ where: { inventory: { quantity: { gt: 5 } } } }), lines = [{ variantId: v.id, quantity: 1 }], q = ok(await boss.rpc("kt_quote", { lines, district: "Dhaka" })); ok(await boss.rpc("kt_order", { d: { name: "Rafi Karim", phone: "01912345678", email: "pages@example.com", address: "Road 3", city: "Uttara", district: "Dhaka", notes: "", method: "COD", lines, expectedTotal: q.total } })); }
if (only !== "flows") await Promise.all([["phone", "small"], ["tablet"], ["laptop"], ["desktop"]].map(async (g) => { for (const n of g) await crawl(n); }));
console.log(`\n${pass} passed, ${failed.length} failed`);
await browser.close(); stopMocks(); await db.$disconnect(); process.exit(failed.length ? 1 : 0);
