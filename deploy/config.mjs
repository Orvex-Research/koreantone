/**
 * Writes site/config.js from the settings of GitHub or Cloudflare, so the project address and key are not in the repository.
 *   SUPABASE_URL   https://xxxx.supabase.co
 *   SUPABASE_KEY   the Publishable key (sb_publishable_...). Browsers see it, which is what it is made for.
 *   SITE_URL       optional: your own domain, for Google and shared links
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const dir = new URL(`${process.env.SITE_DIR ?? "../site"}/`, import.meta.url), env = (k) => (process.env[k] ?? "").trim().replace(/^["']|["']$/g, "");
const stop = (m) => { console.error(`\n${process.env.GITHUB_ACTIONS ? "::error::" : ""}${m}\n`); process.exit(1); };
const url = env("SUPABASE_URL").replace(/\/+$/, "").replace(/\/rest\/v1$/, ""), key = env("SUPABASE_KEY");
if (!url) stop("SUPABASE_URL is missing. Add it in the settings, then run this again.");
if (!key) stop("SUPABASE_KEY is missing. Add your Publishable key in the settings, then run this again.");
if (!/^https:\/\/[a-z0-9.-]+$/i.test(url) && !process.env.LOCAL_TEST) stop("SUPABASE_URL should look like https://xxxx.supabase.co");
let role = ""; try { role = JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString()).role; } catch { /* new keys carry no role */ }
if (key.startsWith("sb_secret_") || role === "service_role") stop("SUPABASE_KEY holds the SECRET key. Everyone could then read and change your shop. Use the Publishable key, and make a new secret key in Supabase.");
if (!key.startsWith("sb_publishable_") && role !== "anon") stop("SUPABASE_KEY should start with sb_publishable_");
let site = env("SITE_URL"); if (site) { try { site = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).href.replace(/\/*$/, "/"); } catch { stop("SITE_URL should look like https://example.com"); } }
writeFileSync(new URL("config.js", dir), `window.KT_CONFIG = ${JSON.stringify({ url, key, site: site.replace(/\/$/, "") }, null, 2)};\n`);
// The few places that need the full address in plain files, because Google and Facebook read them without running the site.
const OLD = "https://koreantone.com/", edit = (f, fn) => { const p = new URL(f, dir); if (existsSync(p)) writeFileSync(p, fn(readFileSync(p, "utf8"))); };
const names = "index shop product category collections brand ingredient cart checkout order login register forgot reset account track about contact journal policies faq wishlist compare admin 404".split(" ");
for (const n of names) edit(`${n}.html`, (s) => s.replaceAll(OLD, site));
if (site) { edit("sitemap.xml", (s) => s.replaceAll(OLD, site)); edit("robots.txt", (s) => s.replaceAll(OLD, site)); } else edit("robots.txt", (s) => s.replace(/^Sitemap:.*\n?/m, ""));
// A wrong address such as /a/b/c shows this page too, and its files must still be found.
edit("404.html", (s) => s.replace("<head>\n", `<head>\n<base href="${site ? new URL(site).pathname : "/"}">\n`).replace("<head>\r\n", `<head>\r\n<base href="${site ? new URL(site).pathname : "/"}">\r\n`));
console.log(`config.js is ready${site ? ` for ${site}` : ""}.`);
