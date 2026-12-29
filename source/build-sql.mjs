/** Joins the database files into the two you paste into Supabase. */
import { readFileSync as r, writeFileSync as w } from "node:fs";
const at = (f) => r(new URL(`./sql/${f}`, import.meta.url), "utf8"), D = r(new URL("./src/lib/districts.ts", import.meta.url), "utf8").match(/"([^"]+)"/)[1].split(",");
const districts = `CREATE TABLE "Districts" (name text PRIMARY KEY);\nINSERT INTO "Districts" VALUES ${D.map((d) => `('${d.replace(/'/g, "''")}')`).join(", ")};\n`;
w(new URL("../supabase/1-setup.sql", import.meta.url), `-- KOREAN TONE, step 1 of 2. Paste all of this into Supabase > SQL Editor > New query, then press Run. Run it once, on a new project.\n${at("tables.sql")}${districts}${at("base-raw.sql")}\n${at("functions.sql")}\nselect case when exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'kt media write') then 'Setup finished. Now run 2-demo.sql' else 'Setup finished, but file storage needs one more step. Send this message to your developer. You can run 2-demo.sql now' end as result;\n`);
w(new URL("../supabase/2-demo.sql", import.meta.url), `-- KOREAN TONE, step 2 of 2. Homepage, menus, texts and 24 sample products. Everything can be changed or deleted from the admin page.\nset session_replication_role = origin;\n${at("demo-raw.sql")}\nselect 'Demo content added' as result;\n`);
w(new URL("../supabase/update-functions.sql", import.meta.url), `-- Only for later updates: renews the rules without touching your data.\n${at("functions.sql")}`);
/** Everything an existing project needs in one go. It can be run again without harm and never overwrites what the owner changed. */
const demo = at("demo-raw.sql").split(/;\n(?=INSERT INTO)/).map((q) => q.trim().replace(/;$/, "") + "\nON CONFLICT DO NOTHING;").join("\n");
/** If the owner already made a category, brand or ingredient with the same web address, it takes over the demo's id, so the sample products attach to it. */
const adopt = ["Categories", "Brands", "Ingredients"].map((t) => { const q = at("demo-raw.sql").split(/;\n(?=INSERT INTO)/).find((x) => x.includes(`INSERT INTO "${t}"`)), cols = /\(([^)]*)\)/.exec(q)[1].split(", ").map((c) => c.replace(/"/g, "")); const rows = [...q.matchAll(/^\t\('([a-z0-9]+)', (?:'(?:CATEGORY|COLLECTION)', )?'((?:[^']|'')*)', (?:'[^a-z]*', )?'([a-z0-9-]+)'/gm)]; if (rows.length < 5 || !cols.includes("slug")) throw new Error(`Could not read ${t}`); return rows.map(([, id, name, slug]) => `update "${t}" set id = '${id}' where (slug = '${slug}'${t === "Categories" ? "" : ` or name = '${name}'`}) and id <> '${id}' and not exists (select 1 from "${t}" where id = '${id}');`).join("\n"); }).join("\n");
w(new URL("../supabase/3-update.sql", import.meta.url), `-- KOREAN TONE update. Paste all of this into Supabase > SQL Editor > New query and press Run. Your own changes stay as they are.
${at("functions.sql")}
-- An empty shop gets its homepage, menus, texts and 24 sample products.
do $kt$ begin
if not exists (select 1 from "HomepageSections") then
${adopt}
${demo}
end if;
end $kt$;
-- Dhaka 80, outside 120. A charge you already changed yourself is left alone.
update "ShippingZone" set charge = 80 where name = 'Inside Dhaka' and charge = 70;
-- With every payment method off nobody could order, so Cash on Delivery is switched on.
update "Settings" set value = value || '{"COD": true}' where key = 'payments' and not coalesce((value ->> 'COD')::boolean, true) and not coalesce((value ->> 'BKASH')::boolean, true) and not coalesce((value ->> 'NAGAD')::boolean, true) and not coalesce((value ->> 'SSLCOMMERZ')::boolean, true);
select 'Update finished' as result, (select count(*) from "Products") as products, (select count(*) from "HomepageSections") as homepage_sections, (select string_agg(name || ' ' || charge, ', ' order by sort) from "ShippingZone" where active) as delivery;
`);
/** One small step for a shop that is already running, so the long update need not be pasted again. */
const fn = (n) => new RegExp(`create or replace function ${n}\\([^]*?\\$\\$;\\n`).exec(at("functions.sql"))[0];
w(new URL("../supabase/4-clear-notifications.sql", import.meta.url), `-- KOREAN TONE: lets the admin clear notifications. Paste into Supabase > SQL Editor > New query and press Run. Orders are not touched.
${fn("kt_live")}${fn("kt_clear")}revoke all on function kt_clear(text, boolean) from public, anon;
grant execute on function kt_clear(text, boolean) to authenticated, service_role;
notify pgrst, 'reload schema';
select 'Ready: notifications can be cleared from the admin' as result;
`);
/** Visitors by country, for a shop that is already running. */
w(new URL("../supabase/6-countries.sql", import.meta.url), `-- KOREAN TONE: visitors by country in the admin. Paste into Supabase > SQL Editor > New query and press Run. It only adds a way to read, nothing is changed or deleted.
${fn("kt_countries")}revoke all on function kt_countries(int, text) from public, anon;
grant execute on function kt_countries(int, text) to authenticated, service_role;
notify pgrst, 'reload schema';
select 'Ready: open Visitors in the admin' as result;
`);
/** Reviews without signing in, for a shop that is already running. */
w(new URL("../supabase/7-guest-reviews.sql", import.meta.url), `-- KOREAN TONE: reviews without signing in, with a switch in the admin under Reviews. Paste into Supabase > SQL Editor > New query and press Run. No review, order or product is changed or deleted, and it can be run again without harm.
${fn("kt_save_setting")}${fn("kt_review")}revoke all on function kt_save_setting(text, jsonb), kt_review(jsonb) from public, anon;
grant execute on function kt_save_setting(text, jsonb) to authenticated, service_role;
grant execute on function kt_review(jsonb) to anon, authenticated, service_role;
insert into "Settings" (key, value) values ('reviews', '{"guest": true}') on conflict (key) do nothing;
notify pgrst, 'reload schema';
select 'Ready: open Reviews in the admin' as result;
`);
/** Everything invented for the first look goes. A sample the owner made into a product of their own has another name, and stays. */
const names = at("demo-raw.sql").match(/INSERT INTO "Products"[^]*?;\n(?=INSERT|$)/)[0].match(/^\t\('[a-z0-9]+', '[a-z0-9-]+', '(?:[^']|'')*'/gm).map((x) => x.replace(/^\t\('[a-z0-9]+', '[a-z0-9-]+', /, "")); if (names.length !== 24) throw new Error(`Sample products: ${names.length}`);
const made = at("demo-raw.sql").match(/INSERT INTO "Brands"[^]*?;\n/)[0].match(/^\t\('([a-z0-9]+)'/gm).map((x) => x.trim().slice(1)); if (made.length !== 5) throw new Error("Sample brands");
const guests = r(new URL("../supabase/7-guest-reviews.sql", import.meta.url), "utf8").replace(/^--.*\n/, "").replace(/select 'Ready[^\n]*\n$/, "");
w(new URL("../supabase/8-remove-demo.sql", import.meta.url), `-- KOREAN TONE: deletes the sample products, reviews, orders and brands, and turns on reviews without signing in. Paste into Supabase > SQL Editor > New query and press Run.
-- This cannot be undone. Products you added yourself, real orders, customers, categories, pages and settings stay. It can be run again without harm.
update "Products" set "isDemo" = false where "isDemo" and name <> all (array[${names.join(", ")}]);
delete from "Reviews" where "isDemo";
delete from "Orders" where "isDemo";
delete from "Products" where "isDemo";
-- What was typed while trying things out, and only where no product uses it.
delete from "Products" where slug = 'korean-skincare-cosmetics-in-bangladesh-korean-tone' and "brandId" in (select id from "Brands" where slug = 'dsgfdsgfgf');
delete from "Categories" c where slug = 'dsfds' and name = 'dsfds' and not exists (select 1 from "_CategoryToProduct" x where x."A" = c.id) and not exists (select 1 from "Categories" k where k."parentId" = c.id);
delete from "Ingredients" i where slug = 'zsdfgdsgg' and not exists (select 1 from "ProductIngredient" x where x."ingredientId" = i.id);
delete from "Brands" b where (id in (${made.join(", ")}) or name = 'dsgfdsgfgf') and not exists (select 1 from "Products" p where p."brandId" = b.id);
select kt_rating(id) from "Products";
${guests}select 'Sample content removed' as result, (select count(*) from "Products") as your_products, (select count(*) from "Products" where status = 'PUBLISHED') as shown_in_the_shop, (select count(*) from "Brands") as brands, (select count(*) from "Orders") as orders;
`);
/** The first answer of the database without the long list of ingredients, for a shop that is already running. */
const sqlFn = (n) => new RegExp(`create or replace function ${n}\\([^]*?\\$\\$;\\n`).exec(at("functions.sql"))[0];
w(new URL("../supabase/9-faster.sql", import.meta.url), `-- KOREAN TONE: every page opens with less to load. Paste into Supabase > SQL Editor > New query and press Run. Nothing is changed or deleted, and it can be run again without harm.
${sqlFn("kt_boot")}notify pgrst, 'reload schema';
select 'Ready: pages load less now' as result, pg_size_pretty(length(kt_boot()::text)::bigint) as first_answer;
`);
/** New products reach shared links and Google by themselves: the database tells GitHub to make the site again. */
w(new URL("../supabase/10-auto-publish.sql", import.meta.url), `-- KOREAN TONE: after a change in the admin the site is made again by itself. Paste into Supabase > SQL Editor > New query and press Run. No product or order is touched, and it can be run again without harm.
-- It starts working once the GitHub key is saved, see the message this file came with.
${at("auto-publish.sql")}select 'Ready. Now save the GitHub key' as result;
`);
/** The Google tag for this shop, and the sentence about it on the privacy page. */
w(new URL("../supabase/5-google-facebook.sql", import.meta.url), `-- KOREAN TONE: Google tag and privacy text. Paste into Supabase > SQL Editor > New query and press Run. It can be run again without harm, and never changes an ID you saved in the admin page.
insert into "Settings" (key, value) values ('tracking', '{"googleTag": "GTM-WTL8JMV8", "metaPixelId": "", "metaTestCode": ""}')
on conflict (key) do update set value = '{"googleTag": "GTM-WTL8JMV8"}'::jsonb || "Settings".value, "updatedAt" = now();
${at("functions.sql").slice(at("functions.sql").indexOf("-- The privacy page says that Google"))}select 'Ready' as result, value ->> 'googleTag' as google_tag, nullif(value ->> 'metaPixelId', '') as facebook_pixel from "Settings" where key = 'tracking';
`);
