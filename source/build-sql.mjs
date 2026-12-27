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
/** The Google tag for this shop, and the sentence about it on the privacy page. */
w(new URL("../supabase/5-google-facebook.sql", import.meta.url), `-- KOREAN TONE: Google tag and privacy text. Paste into Supabase > SQL Editor > New query and press Run. It can be run again without harm, and never changes an ID you saved in the admin page.
insert into "Settings" (key, value) values ('tracking', '{"googleTag": "GTM-WTL8JMV8", "metaPixelId": "", "metaTestCode": ""}')
on conflict (key) do update set value = '{"googleTag": "GTM-WTL8JMV8"}'::jsonb || "Settings".value, "updatedAt" = now();
${at("functions.sql").slice(at("functions.sql").indexOf("-- The privacy page says that Google"))}select 'Ready' as result, value ->> 'googleTag' as google_tag, nullif(value ->> 'metaPixelId', '') as facebook_pixel from "Settings" where key = 'tracking';
`);
