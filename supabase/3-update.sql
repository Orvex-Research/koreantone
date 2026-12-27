-- KOREAN TONE update. Paste all of this into Supabase > SQL Editor > New query and press Run. Your own changes stay as they are.
-- ───────────── Korean Tone: rules that run inside the database ─────────────
-- The website is only HTML, CSS and JavaScript, so everything that must not be trusted to a browser lives here:
-- prices, stock, coupons, permissions, blocking and payment status.
alter table "SignIn" add column if not exists sid text;
create unique index if not exists "SignIn_sid_key" on "SignIn" (sid);
alter table "Orders" add column if not exists announced boolean not null default false;

-- Visits: one line for each browser, and one for each page it opened. No IP address is kept here.
create table if not exists "Visitors" (id text primary key, "firstAt" timestamptz not null default now(), "seenAt" timestamptz not null default now(), path text not null default '/', title text not null default '', views int not null default 0, agent text not null default '', country text, source text not null default '', "userId" text);
create table if not exists "PageViews" (id bigint generated always as identity primary key, visitor text not null, path text not null, title text not null default '', source text not null default '', at timestamptz not null default now());
create index if not exists "PageViews_at" on "PageViews" (at); create index if not exists "PageViews_path_at" on "PageViews" (path, at); create index if not exists "PageViews_visitor" on "PageViews" (visitor, at desc); create index if not exists "Visitors_seen" on "Visitors" ("seenAt");

create or replace function kt_fail(code int, msg text, fields jsonb default null) returns void language plpgsql as $$
begin raise exception using errcode = 'PT' || code, message = msg, detail = coalesce(fields::text, ''); end $$;
create or replace function kt_claim(k text) returns text language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> k $$;
create or replace function kt_head(k text) returns text language sql stable as $$ select nullif(current_setting('request.headers', true), '')::jsonb ->> k $$;
-- Supabase sits behind Cloudflare, which writes the visitor's real address into cf-connecting-ip.
create or replace function kt_ip() returns text language sql stable as $$ select left(regexp_replace(coalesce(kt_head('cf-connecting-ip'), trim(split_part(kt_head('x-forwarded-for'), ',', 1)), 'local'), '^::ffff:', ''), 64) $$;
create or replace function kt_country() returns text language sql stable as $$ select case when upper(kt_head('cf-ipcountry')) ~ '^[A-Z]{2}$' and upper(kt_head('cf-ipcountry')) <> 'XX' then upper(kt_head('cf-ipcountry')) end $$;

-- A signed-in person counts only while the session still exists, so "sign out everywhere" works at once.
create or replace function kt_session() returns text language sql stable security definer set search_path = public as $$
  select s.user_id::text from auth.sessions s where s.id::text = kt_claim('session_id') and s.user_id::text = kt_claim('sub') and (s.not_after is null or s.not_after > now()) $$;
create or replace function kt_uid() returns text language sql stable security definer set search_path = public as $$ select u.id from "Users" u where u.id = kt_session() and not u.disabled $$;
create or replace function kt_staff() returns text language sql stable security definer set search_path = public as $$ select a.id from "AdminUsers" a where a.id = kt_session() and a.active $$;
create or replace function kt_can(p text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from "AdminUsers" a join "Roles" r on r.id = a."roleId" where a.id = kt_staff() and (r.system or exists (select 1 from "_PermissionToRole" x join "Permissions" q on q.id = x."A" where x."B" = r.id and q.key = p))) $$;
create or replace function kt_need(p text) returns text language plpgsql stable security definer set search_path = public as $$
declare a text := kt_staff();
begin
  if a is null then perform kt_fail(401, 'Please sign in to continue.'); end if;
  if p <> '' and not kt_can(p) then perform kt_fail(403, 'Your role doesn''t allow this.'); end if;
  return a;
end $$;
create or replace function kt_name() returns text language sql stable security definer set search_path = public as $$ select name from "AdminUsers" where id = kt_staff() $$;
create or replace function kt_log(action text, entity text, eid text, summary text) returns void language sql security definer set search_path = public as $$
  insert into "ActivityLogs" ("adminId", action, entity, "entityId", summary, ip) select kt_staff(), action, entity, eid, left(summary, 500), kt_ip() where kt_staff() is not null $$;
create or replace function kt_note(t text, ttl text, b text, h text default null) returns void language sql security definer set search_path = public as $$ insert into "Notifications" (type, title, body, href) values (t, left(ttl, 200), left(b, 5000), h) $$;
create or replace function kt_rate(k text, max int, secs int) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into "RateLimit" (key, count, "resetAt") values (k, 1, now() + make_interval(secs => secs))
  on conflict (key) do update set count = case when "RateLimit"."resetAt" < now() then 1 else "RateLimit".count + 1 end, "resetAt" = case when "RateLimit"."resetAt" < now() then excluded."resetAt" else "RateLimit"."resetAt" end returning count into n;
  if n > max then perform kt_fail(429, 'Too many attempts. Please wait a few minutes and try again.'); end if;
  if random() < 0.01 then delete from "RateLimit" where "resetAt" < now(); end if;
end $$;
create or replace function kt_blocked(ip text, phone text default null, email text default null) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from "Block" b where ((b.kind = 'IP' and b.value = ip) or (b.kind = 'PHONE' and b.value = phone) or (b.kind = 'EMAIL' and b.value = lower(email))) and (b."expiresAt" is null or b."expiresAt" > now())) $$;
-- Runs before every request to the database: a blocked address gets nothing, except staff who are signed in.
create or replace function kt_gate() returns void language plpgsql stable security definer set search_path = public as $$
begin if kt_blocked(kt_ip()) and kt_staff() is null and current_setting('role', true) <> 'service_role' then perform kt_fail(403, 'This store is not available from your address.'); end if; end $$;

create or replace function kt_set(k text, f text) returns text language sql stable security definer set search_path = public as $$ select value ->> f from "Settings" where key = k $$;
create or replace function kt_on(k text, f text, d boolean) returns boolean language sql stable security definer set search_path = public as $$ select coalesce(kt_set(k, f)::boolean, d) $$;
create or replace function kt_int(k text, f text, d int) returns int language sql stable security definer set search_path = public as $$ select coalesce(kt_set(k, f)::int, d) $$;
create or replace function kt_taka(n int) returns text language sql immutable as $$ select '৳' || case when abs(n) < 1000 then n::text else regexp_replace(left(n::text, -3), '(\d)(?=(\d\d)+$)', '\1,', 'g') || ',' || right(n::text, 3) end $$;
create or replace function kt_phone(p text) returns text language sql immutable as $$ select regexp_replace(regexp_replace(coalesce(p, ''), '[\s-]', '', 'g'), '^\+?88(?=01)', '') $$;
create or replace function kt_text(d jsonb, k text, max int, label text) returns text language plpgsql as $$
declare v text := btrim(coalesce(d ->> k, ''));
begin
  if v = '' then perform kt_fail(422, 'Please check the highlighted fields.', jsonb_build_object(k, label || ' is required')); end if;
  if length(v) > max then perform kt_fail(422, 'Please check the highlighted fields.', jsonb_build_object(k, 'Keep this under ' || max || ' characters')); end if;
  return v;
end $$;
create or replace function kt_email(d jsonb, k text, required boolean) returns text language plpgsql as $$
declare v text := lower(btrim(coalesce(d ->> k, '')));
begin
  if (v = '' and required) or (v <> '' and (v !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or length(v) > 200)) then perform kt_fail(422, 'Please check the highlighted fields.', jsonb_build_object(k, 'Enter a valid email address')); end if;
  return v;
end $$;
create or replace function kt_mobile(d jsonb, k text, required boolean) returns text language plpgsql as $$
declare v text := kt_phone(d ->> k);
begin
  if (v = '' and required) or (v <> '' and v !~ '^01[3-9]\d{8}$') then perform kt_fail(422, 'Please check the highlighted fields.', jsonb_build_object(k, 'Enter a valid Bangladeshi mobile number, e.g. 01712345678')); end if;
  return v;
end $$;

-- ───────────── Opening the site ─────────────
create or replace function kt_boot() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('country', kt_country(), 'ip', kt_ip(), 'push', exists (select 1 from "Secret" where key = 'vapid'),
    'home', (select coalesce(jsonb_agg(to_jsonb(h) order by h.sort), '[]') from (select id, type, label, content, sort from "HomepageSections" where enabled) h),
    'banners', (select coalesce(jsonb_agg(to_jsonb(b) order by b.sort), '[]') from "Banners" b where active),
    'zones', (select coalesce(jsonb_agg(to_jsonb(z) order by z.sort), '[]') from "ShippingZone" z where active),
    'ingredients', (select coalesce(jsonb_agg(to_jsonb(i) order by i.name), '[]') from "Ingredients" i),
    'settings', (select coalesce(jsonb_object_agg(key, case when key = 'site' then value - 'orderEmail' else value end), '{}') from "Settings" where key <> 'gateways'),
    'categories', (select coalesce(jsonb_agg(to_jsonb(c) order by c.sort, c.name), '[]') from (select id, kind, name, slug, description, image, sort, "parentId", featured, "seoTitle", "seoDescription", guide, faq from "Categories" where active) c),
    'brands', (select coalesce(jsonb_agg(to_jsonb(b) order by b.name), '[]') from (select id, name, slug from "Brands" where active) b)) $$;
create or replace function kt_search(f jsonb, take int default 12) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare ids text[]; n int; pg int := greatest(1, coalesce((f ->> 'page')::int, 1)); s text := coalesce(f ->> 'sort', 'featured'); words text[] := array(select '%' || replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') || '%' from regexp_split_to_table(btrim(left(coalesce(f ->> 'q', ''), 80)), '\s+') w where w <> '' limit 6);
begin
  take := least(48, greatest(1, take));
  with hit as (select p.* from "Products" p join "Brands" b on b.id = p."brandId" where p.status = 'PUBLISHED'
    and not exists (select 1 from unnest(words) w where not (p.name ilike w or p.tagline ilike w or b.name ilike w
      or exists (select 1 from "_CategoryToProduct" x join "Categories" c on c.id = x."A" where x."B" = p.id and c.name ilike w)
      or exists (select 1 from "ProductIngredient" x join "Ingredients" i on i.id = x."ingredientId" where x."productId" = p.id and i.name ilike w)))
    and (f ->> 'category' is null or exists (select 1 from "_CategoryToProduct" x join "Categories" c on c.id = x."A" left join "Categories" q on q.id = c."parentId" where x."B" = p.id and c.active and f ->> 'category' in (c.slug, q.slug)))
    and (f ->> 'ingredient' is null or exists (select 1 from "ProductIngredient" x join "Ingredients" i on i.id = x."ingredientId" where x."productId" = p.id and i.slug = f ->> 'ingredient'))
    and (coalesce(jsonb_array_length(f -> 'brand'), 0) = 0 or f -> 'brand' ? b.slug)
    and (coalesce(jsonb_array_length(f -> 'skin'), 0) = 0 or p."skinTypes" && array(select jsonb_array_elements_text(f -> 'skin')))
    and (f ->> 'min' is null or p."effectivePrice" >= (f ->> 'min')::numeric) and (f ->> 'max' is null or p."effectivePrice" <= (f ->> 'max')::numeric)
    and (not coalesce((f ->> 'sale')::boolean, false) or p."salePrice" is not null)
    and (not coalesce((f ->> 'stock')::boolean, false) or exists (select 1 from "ProductVariants" v join "Inventory" i on i."variantId" = v.id where v."productId" = p.id and v.active and i.quantity > 0))),
  page as (select id, row_number() over (order by case when s = 'price-asc' then "effectivePrice" end, case when s = 'price-desc' then -"effectivePrice" end, case when s = 'newest' then "createdAt" end desc nulls last, case when s = 'rating' then "ratingAvg" end desc nulls last, case when s = 'rating' then "ratingCount" end desc nulls last, case when s in ('featured') then featured end desc nulls last, case when s in ('featured', 'best') then "soldCount" end desc nulls last, id) r from hit)
  select (select count(*) from hit), array(select id from page order by r offset (pg - 1) * take limit take) into n, ids;
  return jsonb_build_object('total', n, 'page', pg, 'pages', greatest(1, ceil(n::numeric / take)), 'ids', to_jsonb(ids));
end $$;

-- ───────────── Money ─────────────
create or replace function kt_methods() returns text[] language sql stable security definer set search_path = public as $$
  select array(select m from unnest(array['COD', 'BKASH', 'NAGAD', 'SSLCOMMERZ']) m where kt_on('payments', m, true) and (m = 'COD' or kt_on('gateways', m, false))) $$;
create or replace function kt_price(lines jsonb, code text, dist text, uid text, mail text, tel text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare out jsonb := '[]'; l record; q int; sub int := 0; good boolean := true; z "ShippingZone"; c "Coupons"; err text; disc int := 0; ship int := 0; pb text; used int;
begin
  if jsonb_typeof(lines) <> 'array' or jsonb_array_length(lines) > 50 then perform kt_fail(400, 'Your bag couldn''t be read.'); end if;
  for l in with a as (select x ->> 'variantId' id, least(20, sum(greatest(1, least(20, (x ->> 'quantity')::int))))::int n, min(o) o from jsonb_array_elements(lines) with ordinality t(x, o) group by 1)
    select a.n, v.id vid, v.name vn, v.sku, v.active and p.status = 'PUBLISHED' live, p.*, b.name bn, v."priceDelta" delta, greatest(0, coalesce(i.quantity, 0)) stock, (select url from "ProductImages" g where g."productId" = p.id order by sort limit 1) img
    from a join "ProductVariants" v on v.id = a.id join "Products" p on p.id = v."productId" join "Brands" b on b.id = p."brandId" left join "Inventory" i on i."variantId" = v.id order by a.o
  loop
    q := case when l.live then l.stock else 0 end;
    pb := case when not l.live then 'No longer available' when q = 0 then 'Out of stock' when q < l.n then 'Only ' || q || ' left' end;
    good := good and pb is null; sub := sub + (l."effectivePrice" + l.delta) * l.n;
    out := out || jsonb_build_object('variantId', l.vid, 'productId', l.id, 'slug', l.slug, 'name', l.name, 'brand', l.bn, 'variant', l.vn, 'sku', l.sku, 'image', l.img, 'unitPrice', l."effectivePrice" + l.delta, 'listPrice', l.price + l.delta, 'quantity', l.n, 'available', q, 'lineTotal', (l."effectivePrice" + l.delta) * l.n, 'problem', pb);
  end loop;
  select * into z from "ShippingZone" where active and (dist = any (districts) or cardinality(districts) = 0) order by (cardinality(districts) = 0), sort limit 1;
  if coalesce(btrim(code), '') <> '' and jsonb_array_length(out) > 0 then
    select * into c from "Coupons" where "Coupons".code = upper(btrim(kt_price.code));
    if c.id is null or not c.active then err := 'That code isn''t valid.';
    elsif c."startsAt" > now() then err := 'That code isn''t active yet.';
    elsif c."endsAt" < now() then err := 'That code has expired.';
    elsif sub < c."minSubtotal" then err := 'Spend ' || kt_taka(c."minSubtotal") || ' or more to use this code.';
    elsif c."usedCount" >= c."usageLimit" then err := 'That code has been fully redeemed.';
    elsif c."perCustomer" is not null then
      select count(*) into used from "Orders" o where o."couponId" = c.id and o.status <> 'CANCELLED' and (o."userId" = uid or (coalesce(mail, '') <> '' and o.email = mail) or (coalesce(tel, '') <> '' and o.phone = tel));
      if used >= c."perCustomer" then err := 'You''ve already used this code.'; end if;
    end if;
    if err is null then disc := case c.type when 'PERCENT' then least(sub * c.value / 100, coalesce(c."maxDiscount", 2147483647)) when 'FIXED' then c.value else 0 end; end if;
  end if;
  disc := least(disc, sub);
  ship := case when jsonb_array_length(out) = 0 or (err is null and c.type = 'FREE_SHIPPING') or sub - disc >= z."freeOver" then 0 else coalesce(z.charge, 0) end;
  return jsonb_build_object('lines', out, 'subtotal', sub, 'discount', disc, 'shipping', ship, 'total', sub - disc + ship, 'ok', good and jsonb_array_length(out) > 0,
    'coupon', case when c.id is not null and err is null then jsonb_build_object('code', c.code, 'description', c.description) end, 'couponError', err, 'couponId', case when err is null then c.id end,
    'zone', case when z.id is not null then jsonb_build_object('name', z.name, 'eta', z.eta, 'freeOver', z."freeOver") end, 'shippingEstimated', dist is null);
end $$;
create or replace function kt_quote(lines jsonb, coupon text default null, district text default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if coalesce(coupon, '') <> '' then perform kt_rate('coupon:' || kt_ip(), 120, 600); end if;
  return (kt_price(lines, coupon, district, kt_uid(), (select email from "Users" where id = kt_uid()), null) - 'couponId') || jsonb_build_object('methods', to_jsonb(kt_methods()), 'codLimit', kt_int('payments', 'codLimit', 20000), 'codNote', coalesce(kt_set('payments', 'codNote'), 'Pay the courier in cash when your parcel arrives.'));
end $$;

create or replace function kt_release(oid text, why text) returns void language plpgsql security definer set search_path = public as $$
declare i record;
begin
  -- The flag flips once, so stock can only ever be returned once.
  update "Orders" set "stockHeld" = false where id = oid and "stockHeld"; if not found then return; end if;
  for i in select * from "OrderItems" where "orderId" = oid and "variantId" is not null order by "variantId" loop
    update "Inventory" set quantity = quantity + i.quantity where "variantId" = i."variantId";
    insert into "InventoryMovement" ("variantId", change, reason, "orderId") values (i."variantId", i.quantity, why, oid);
  end loop;
end $$;
create or replace function kt_uncoupon(cid text) returns void language sql security definer set search_path = public as $$ update "Coupons" set "usedCount" = "usedCount" - 1 where id = cid and "usedCount" > 0 $$;
-- Gives stock back from online orders that were never paid. One with an open payment waits an extra hour, for a late confirmation.
create or replace function kt_expire() returns int language plpgsql security definer set search_path = public as $$
declare o record; n int := 0;
begin
  for o in select id, "couponId" from "Orders" x where status = 'PENDING' and "paymentMethod" <> 'COD' and "paymentStatus" in ('UNPAID', 'FAILED') and "expiresAt" < now() and ("expiresAt" < now() - interval '1 hour' or not exists (select 1 from "Payments" p where p."orderId" = x.id and p.status = 'INITIATED')) limit 50 for update skip locked loop
    update "Orders" set status = 'CANCELLED' where id = o.id; perform kt_release(o.id, 'Payment window expired'); perform kt_uncoupon(o."couponId");
    insert into "OrderEvent" ("orderId", message) values (o.id, 'Cancelled: payment was not completed in time'); n := n + 1;
  end loop; return n;
end $$;
create or replace function kt_announce(oid text) returns void language plpgsql security definer set search_path = public as $$
declare o "Orders"; low text; k int;
begin
  select * into o from "Orders" where id = oid;
  perform kt_note('ORDER', 'New order ' || o.number, o."customerName" || ', ' || kt_taka(o.total) || ', ' || case o."paymentMethod" when 'COD' then 'Cash on Delivery' when 'BKASH' then 'bKash' when 'NAGAD' then 'Nagad' else 'Card / Net Banking (SSLCommerz)' end, '/admin/orders/' || o.id);
  -- Only when this order crossed the level, not on every later sale.
  select string_agg(i.name || ' (' || i."variantName" || '): ' || v.quantity || ' left', E'\n'), count(*) into low, k from "OrderItems" i join "Inventory" v on v."variantId" = i."variantId" where i."orderId" = oid and v.quantity <= v."lowStock" and v.quantity + i.quantity > v."lowStock";
  if k > 0 then perform kt_note('STOCK', case when k = 1 then 'Low stock: ' || split_part(low, ' (', 1) else k || ' items are low on stock' end, low, '/admin/inventory?low=1'); end if;
end $$;
create or replace function kt_order(d jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid text := kt_uid(); q jsonb; l jsonb; m text := d ->> 'method'; oid text; num text; tok text; hold int := kt_int('payments', 'holdMinutes', 30); dev boolean := kt_on('checkout', 'device', true); loc jsonb := case when kt_on('checkout', 'location', true) then nullif(d -> 'place', 'null') end;
  nm text; tel text; mail text; adr text; cty text; dst text := d ->> 'district'; lim int := kt_int('payments', 'codLimit', 20000);
begin
  perform kt_rate('checkout:' || kt_ip(), 20, 900);
  if kt_on('site', 'maintenance', false) then perform kt_fail(503, 'The store is closed for maintenance. Please try again shortly.'); end if;
  if uid is null and not kt_on('checkout', 'guest', true) then perform kt_fail(401, 'Please sign in to place your order.'); end if;
  nm := kt_text(d, 'name', 100, 'Name'); tel := kt_mobile(d, 'phone', true); mail := kt_email(d, 'email', kt_on('checkout', 'emailRequired', false)); adr := kt_text(d, 'address', 300, 'Address'); cty := kt_text(d, 'city', 100, 'City');
  if not exists (select 1 from "Districts" where name = dst) then perform kt_fail(422, 'Please check the highlighted fields.', '{"district":"Choose a district"}'); end if;
  if kt_blocked(kt_ip(), tel, mail) then perform kt_fail(403, 'We can''t take this order online. Please contact us.'); end if;
  if m is null or not m = any (kt_methods()) then perform kt_fail(400, 'That payment method isn''t available.', '{"method":"Choose another method"}'); end if;
  perform kt_expire();
  q := kt_price(d -> 'lines', d ->> 'coupon', dst, uid, mail, tel);
  if jsonb_array_length(q -> 'lines') = 0 then perform kt_fail(400, 'Your bag is empty.'); end if;
  for l in select * from jsonb_array_elements(q -> 'lines') loop if l ->> 'problem' is not null then perform kt_fail(409, (l ->> 'name') || ': ' || (l ->> 'problem') || '. Please update your bag.'); end if; end loop;
  if q ->> 'couponError' is not null then perform kt_fail(409, q ->> 'couponError'); end if;
  if (q ->> 'total')::int is distinct from (d ->> 'expectedTotal')::int then perform kt_fail(409, 'The total has changed to ' || kt_taka((q ->> 'total')::int) || '. Please review it and place your order again.'); end if;
  if m = 'COD' and lim > 0 and (q ->> 'total')::int > lim then perform kt_fail(400, 'Cash on Delivery is available up to ' || kt_taka(lim) || '.'); end if;
  if q ->> 'couponId' is not null then
    update "Coupons" set "usedCount" = "usedCount" + 1 where id = q ->> 'couponId' and ("usageLimit" is null or "usedCount" < "usageLimit");
    if not found then perform kt_fail(409, 'That code has been fully redeemed.'); end if;
  end if;
  loop num := 'KT' || to_char(now() at time zone 'Asia/Dhaka', 'YYMM') || '-' || (100000 + floor(random() * 900000))::int; exit when not exists (select 1 from "Orders" where number = num); end loop;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into "Orders" (number, "accessToken", "userId", "paymentMethod", "customerName", phone, email, address, city, district, notes, lat, lng, accuracy, device, ip, agent, subtotal, discount, shipping, total, "couponId", "couponCode", "expiresAt")
  values (num, tok, uid, m::"PaymentMethod", nm, tel, mail, adr, cty, dst, left(btrim(coalesce(d ->> 'notes', '')), 500), case when abs((loc ->> 'lat')::float) <= 90 then (loc ->> 'lat')::float end, case when abs((loc ->> 'lng')::float) <= 180 then (loc ->> 'lng')::float end, least(1000000, round((loc ->> 'accuracy')::numeric))::int,
    case when dev and length((d -> 'device')::text) < 1000 then nullif(d -> 'device', 'null') end, case when dev then kt_ip() end, case when dev then left(kt_head('user-agent'), 300) end,
    (q ->> 'subtotal')::int, (q ->> 'discount')::int, (q ->> 'shipping')::int, (q ->> 'total')::int, q ->> 'couponId', q #>> '{coupon,code}', case when m <> 'COD' then now() + make_interval(mins => hold) end) returning id into oid;
  -- Always in the same order, so two checkouts can't lock each other out.
  for l in select x from jsonb_array_elements(q -> 'lines') x order by x ->> 'variantId' loop
    update "Inventory" set quantity = quantity - (l ->> 'quantity')::int where "variantId" = l ->> 'variantId' and quantity >= (l ->> 'quantity')::int;
    if not found then perform kt_fail(409, (l ->> 'name') || ' just sold out in that quantity. Please review your bag.'); end if;
    insert into "InventoryMovement" ("variantId", change, reason, "orderId") values (l ->> 'variantId', -(l ->> 'quantity')::int, 'Order placed', oid);
    insert into "OrderItems" ("orderId", "productId", "variantId", name, "brandName", "variantName", sku, image, "unitPrice", quantity) values (oid, l ->> 'productId', l ->> 'variantId', l ->> 'name', l ->> 'brand', l ->> 'variant', l ->> 'sku', l ->> 'image', (l ->> 'unitPrice')::int, (l ->> 'quantity')::int);
  end loop;
  insert into "OrderEvent" ("orderId", message) values (oid, 'Order placed');
  if m = 'COD' then perform kt_announce(oid); end if;
  return jsonb_build_object('number', num, 'key', tok, 'method', m);
end $$;
-- What a customer sees with the private link of an order. Device, address of the visitor and staff notes stay out.
create or replace function kt_view(num text, k text) returns jsonb language sql stable security definer set search_path = public as $$
  select (to_jsonb(o) - array['ip', 'agent', 'device', 'lat', 'lng', 'accuracy', 'couponId', 'stockHeld', 'announced']) || jsonb_build_object('items', (select jsonb_agg(to_jsonb(i) || jsonb_build_object('product', (select jsonb_build_object('slug', p.slug) from "Products" p where p.id = i."productId" and p.status = 'PUBLISHED')) order by i.id) from "OrderItems" i where i."orderId" = o.id),
    'events', (select coalesce(jsonb_agg(to_jsonb(e) order by e."createdAt" desc), '[]') from "OrderEvent" e where e."orderId" = o.id and (e.public or e.note)))
  from "Orders" o where o.number = num and o."accessToken" = k $$;
-- Lets a browser that holds the private keys of its own orders ask what changed.
create or replace function kt_watch(l jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('number', o.number, 'status', o.status, 'courier', o.courier, 'tracking', o."trackingNumber", 'note', (select jsonb_build_object('id', e.id, 'text', e.message) from "OrderEvent" e where e."orderId" = o.id and e.note order by e."createdAt" desc limit 1))), '[]')
  from "Orders" o where exists (select 1 from jsonb_array_elements(case when jsonb_typeof(l) = 'array' then l else '[]' end) with ordinality t(x, n) where n <= 12 and o.number = x ->> 'number' and o."accessToken" = x ->> 'key') $$;
-- What the bell in the shop asks for: the visitor's own orders, and offers of the last month.
create or replace function kt_pulse(l jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('orders', kt_watch(l), 'offers', case when kt_on('alerts', 'push', true) then (select coalesce(jsonb_agg(to_jsonb(c) order by c."createdAt" desc), '[]') from (select id, title, body, href, image, "createdAt" from "Campaign" where "createdAt" > now() - interval '30 days' order by "createdAt" desc limit 10) c) else '[]' end) $$;
create or replace function kt_track(num text, tel text) returns jsonb language plpgsql security definer set search_path = public as $$
declare o "Orders"; r jsonb;
begin
  perform kt_rate('track:' || kt_ip(), 15, 900); tel := kt_mobile(jsonb_build_object('phone', tel), 'phone', true); num := upper(btrim(coalesce(num, '')));
  if num <> '' then
    select * into o from "Orders" where number = num and phone = tel;
    if o.id is null then perform kt_fail(404, 'We couldn''t find an order with that number and phone.'); end if;
    return jsonb_build_object('number', o.number, 'key', o."accessToken");
  end if;
  if not kt_on('checkout', 'phoneTracking', true) then perform kt_fail(422, 'Please check the highlighted fields.', '{"number":"Order number is required"}'); end if;
  perform kt_rate('track:' || tel, 20, 900);
  -- A phone number is easy to guess, so names, addresses, products and amounts stay out of this list.
  select jsonb_agg(to_jsonb(x)) into r from (select number, status, "createdAt", courier, "trackingNumber", "trackingUrl", (select count(*) from "OrderItems" i where i."orderId" = q.id) items from "Orders" q where phone = tel order by "createdAt" desc limit 10) x;
  if r is null then perform kt_fail(404, 'We couldn''t find an order with that phone number.'); end if;
  return jsonb_build_object('orders', r);
end $$;

-- ───────────── Customers ─────────────
create or replace function kt_hello(d jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := kt_session(); u "Users"; mail text; meta jsonb; fresh boolean := false;
begin
  if me is null then return '{"user":null,"wishlist":[]}'; end if;
  select lower(email), raw_user_meta_data into mail, meta from auth.users where id::text = me;
  select * into u from "Users" where id = me;
  if u.id is null then
    if exists (select 1 from "AdminUsers" where id = me) and not coalesce((d ->> 'join')::boolean, false) then return '{"user":null,"wishlist":[]}'; end if;
    delete from "Users" where email = mail and not exists (select 1 from auth.users a where a.id::text = "Users".id);
    insert into "Users" (id, email, name, phone) values (me, mail, left(coalesce(nullif(btrim(meta ->> 'name'), ''), split_part(mail, '@', 1)), 100), case when kt_phone(meta ->> 'phone') ~ '^01[3-9]\d{8}$' then kt_phone(meta ->> 'phone') end) returning * into u; fresh := true;
  elsif u.email <> mail then update "Users" set email = mail where id = me returning * into u; end if;
  if u.disabled or kt_blocked(kt_ip(), u.phone, u.email) then delete from auth.sessions where id::text = kt_claim('session_id'); return '{"user":null,"wishlist":[],"blocked":true}'; end if;
  insert into "SignIn" (result, email, "userId", ip, agent, country, sid) values (case when fresh then 'REGISTER' else 'PASSWORD' end, u.email, me, kt_ip(), coalesce(left(kt_head('user-agent'), 300), ''), kt_country(), kt_claim('session_id')) on conflict (sid) do nothing;
  return jsonb_build_object('user', jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email, 'phone', u.phone), 'wishlist', (select coalesce(jsonb_agg("productId"), '[]') from "Wishlists" where "userId" = me));
end $$;
create or replace function kt_failed(mail text, who text default 'CUSTOMER') returns void language plpgsql security definer set search_path = public as $$
begin
  perform kt_rate('failed:' || kt_ip(), 40, 900);
  insert into "SignIn" (kind, result, email, ip, agent, country, "userId") values (case when who = 'ADMIN' then 'ADMIN' else 'CUSTOMER' end, 'FAILED', left(lower(btrim(mail)), 200), kt_ip(), coalesce(left(kt_head('user-agent'), 300), ''), kt_country(), (select id from "Users" where email = lower(btrim(mail)) and who <> 'ADMIN'));
end $$;
create or replace function kt_profile(d jsonb) returns void language plpgsql security definer set search_path = public as $$
begin if kt_uid() is null then perform kt_fail(401, 'Please sign in to continue.'); end if; update "Users" set name = kt_text(d, 'name', 100, 'Name'), phone = nullif(kt_mobile(d, 'phone', false), '') where id = kt_uid(); end $$;
create or replace function kt_rating(pid text) returns void language sql security definer set search_path = public as $$
  update "Products" set "ratingAvg" = coalesce((select round(avg(rating), 1) from "Reviews" where "productId" = pid and status = 'APPROVED'), 0), "ratingCount" = (select count(*) from "Reviews" where "productId" = pid and status = 'APPROVED') where id = pid $$;
create or replace function kt_review(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare me text := kt_uid(); p "Products"; r int := (d ->> 'rating')::int; nm text; b text;
begin
  -- Without an account only where the shop allows it, and only a new review: never a change to one that is there.
  if me is null and (d ->> 'id' is not null or not kt_on('reviews', 'guest', false)) then perform kt_fail(401, 'Please sign in to continue.'); end if; perform kt_rate('review:' || coalesce(me, kt_ip()), 10, 3600);
  if r is null or r not between 1 and 5 then perform kt_fail(422, 'Please check the highlighted fields.', '{"rating":"Choose a rating"}'); end if; b := kt_text(d, 'body', 2000, 'Review');
  if d ->> 'id' is not null then
    update "Reviews" set rating = r, title = left(btrim(coalesce(d ->> 'title', '')), 120), body = b, status = 'PENDING' where id = d ->> 'id' and "userId" = me returning "productId" into nm;
    if nm is null then perform kt_fail(404, 'Review not found.'); end if; perform kt_rating(nm); return;
  end if;
  select * into p from "Products" where id = d ->> 'productId' and status = 'PUBLISHED'; if p.id is null then perform kt_fail(404, 'Product not found.'); end if;
  if exists (select 1 from "Reviews" where "productId" = p.id and "userId" = me) then perform kt_fail(409, 'You''ve already reviewed this product. You can edit it from your account.'); end if;
  if me is null then nm := kt_text(d, 'name', 60, 'Name'); else select name into nm from "Users" where id = me; end if;
  insert into "Reviews" ("productId", "userId", "authorName", rating, title, body, verified) values (p.id, me, nm, r, left(btrim(coalesce(d ->> 'title', '')), 120), b, exists (select 1 from "OrderItems" i join "Orders" o on o.id = i."orderId" where i."productId" = p.id and o."userId" = me and o.status = 'DELIVERED'));
  perform kt_note('REVIEW', 'New review: ' || p.name, nm || ' gave ' || r || ' of 5', '/admin/reviews');
end $$;
create or replace function kt_unreview(rid text) returns void language plpgsql security definer set search_path = public as $$
declare r "Reviews"; begin
  delete from "Reviews" where id = rid and ("userId" = kt_uid() or kt_can('reviews.manage')) returning * into r; if r.id is null then perform kt_fail(404, 'Review not found.'); end if;
  perform kt_rating(r."productId"); perform kt_log('delete', 'review', rid, 'Deleted review by ' || r."authorName");
end $$;
create or replace function kt_contact(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare a text; b text; c text; e text;
begin
  perform kt_rate('contact:' || kt_ip(), 5, 3600); a := kt_text(d, 'name', 100, 'Name'); e := kt_email(d, 'email', true); b := kt_text(d, 'subject', 150, 'Subject'); c := kt_text(d, 'body', 4000, 'Message');
  insert into "ContactMessage" (name, email, subject, body) values (a, e, b, c); perform kt_note('MESSAGE', 'Message: ' || b, a || ' (' || e || E')\n\n' || c);
end $$;
create or replace function kt_news(mail text) returns void language plpgsql security definer set search_path = public as $$
begin perform kt_rate('news:' || kt_ip(), 10, 3600); insert into "Subscriber" (email) values (kt_email(jsonb_build_object('email', mail), 'email', true)) on conflict (email) do nothing; end $$;
create or replace function kt_push(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare st boolean := coalesce((d ->> 'staff')::boolean, false); tel text; e text := d ->> 'endpoint';
begin
  perform kt_rate('push:' || kt_ip(), 30, 3600);
  if e is null or length(e) > 1000 or not (e ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/' or e like (select value from "Secret" where key = 'push_test') || '%') then perform kt_fail(422, 'This browser''s push service isn''t supported'); end if;
  if st and kt_staff() is null then perform kt_fail(401, 'Please sign in to continue.'); end if;
  if not st and not kt_on('alerts', 'push', true) then perform kt_fail(404, 'Not found.'); end if;
  -- A phone number is attached only when the visitor holds the private key of one of its orders.
  select phone into tel from "Orders" where number = d #>> '{order,number}' and "accessToken" = d #>> '{order,key}';
  insert into "PushSub" (endpoint, p256dh, auth, "adminId", "userId", phone) values (e, left(d #>> '{keys,p256dh}', 200), left(d #>> '{keys,auth}', 60), case when st then kt_staff() end, case when not st then kt_uid() end, case when not st then tel end)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, "adminId" = coalesce(excluded."adminId", "PushSub"."adminId"), "userId" = coalesce(excluded."userId", "PushSub"."userId"), phone = coalesce(excluded.phone, "PushSub".phone);
end $$;
create or replace function kt_unpush(e text) returns void language sql security definer set search_path = public as $$ delete from "PushSub" where endpoint = e $$;
create or replace function kt_pushkey() returns text language sql stable security definer set search_path = public as $$ select value::jsonb ->> 'publicKey' from "Secret" where key = 'vapid' $$;

-- ───────────── Staff ─────────────
-- Only for you, in the Supabase SQL editor:  select make_owner('you@example.com');
create or replace function make_owner(mail text) returns text language plpgsql security definer set search_path = public as $$
declare u auth.users;
begin
  select * into u from auth.users where lower(email) = lower(btrim(mail));
  if u.id is null then raise exception 'No user with this email yet. Add it first under Authentication > Users > Add user.'; end if;
  insert into "AdminUsers" (id, email, name, "roleId") values (u.id::text, lower(u.email), coalesce(u.raw_user_meta_data ->> 'name', 'Owner'), (select id from "Roles" where name = 'Owner')) on conflict (id) do update set "roleId" = excluded."roleId", active = true;
  delete from "Block" where kind = 'IP';
  return lower(u.email) || ' is now an Owner. Open the admin page and sign in.';
end $$;
create or replace function kt_admin() returns jsonb language plpgsql security definer set search_path = public as $$
declare a "AdminUsers"; r "Roles";
begin
  select * into a from "AdminUsers" where id = kt_staff(); if a.id is null then return null; end if; select * into r from "Roles" where id = a."roleId";
  insert into "SignIn" (kind, result, email, ip, agent, country, sid) values ('ADMIN', 'PASSWORD', a.email, kt_ip(), coalesce(left(kt_head('user-agent'), 300), ''), kt_country(), kt_claim('session_id')) on conflict (sid) do nothing;
  if found then update "AdminUsers" set "lastLoginAt" = now() where id = a.id; perform kt_log('login', 'admin', a.id, a.name || ' signed in'); end if;
  return jsonb_build_object('id', a.id, 'name', a.name, 'email', a.email, 'role', r.name, 'permissions', (select jsonb_agg(key) from "Permissions" p where r.system or exists (select 1 from "_PermissionToRole" x where x."A" = p.id and x."B" = r.id)));
end $$;
create or replace function kt_live() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform kt_need(''); perform kt_expire();
  return jsonb_build_object('unread', (select count(*) from "Notifications" where "readAt" is null), 'pending', case when kt_can('orders.view') then (select count(*) from "Orders" where status = 'PENDING') else 0 end,
    'last', case when kt_can('orders.view') then (select to_jsonb(x) from (select id, title, body, href, "createdAt" as at from "Notifications" where type = 'ORDER' order by "createdAt" desc limit 1) x) end);
end $$;
create or replace function kt_read(nid text default null) returns void language plpgsql security definer set search_path = public as $$ begin perform kt_need(''); update "Notifications" set "readAt" = now() where "readAt" is null and (nid is null or id = nid); end $$;
-- Takes one notification off the list, or only the read ones, or all of them. The orders themselves are not touched.
create or replace function kt_clear(nid text default null, seen boolean default false) returns int language plpgsql security definer set search_path = public as $$
declare n int; begin perform kt_need('orders.manage'); delete from "Notifications" where (nid is null or id = nid) and (not seen or "readAt" is not null); get diagnostics n = row_count; return n; end $$;
create or replace function kt_sum(oid text) returns text language sql stable security definer set search_path = public as $$ select number || ': ' || "customerName" || ', ' || phone || ', ' || kt_taka(total) || ', ' || status || ', ' || "paymentStatus" from "Orders" where id = oid $$;

create or replace function kt_step(s text) returns text language sql immutable as $$ select case s when 'SHIPPED' then 'transferred' else lower(s) end $$;
create or replace function kt_act(oid text, d jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := kt_need('orders.manage'); byn text := kt_name(); o "Orders"; act text := d ->> 'action'; t text; c text; ship int; tot int; ok text[];
begin
  select * into o from "Orders" where id = oid for update; if o.id is null then perform kt_fail(404, 'Not found.'); end if;
  if act = 'status' then
    t := d ->> 'status';
    ok := case o.status when 'PENDING' then array['CONFIRMED', 'CANCELLED'] when 'CONFIRMED' then array['PROCESSING', 'SHIPPED', 'CANCELLED'] when 'PROCESSING' then array['SHIPPED', 'CANCELLED'] when 'SHIPPED' then array['DELIVERED', 'CANCELLED'] else array[]::text[] end;
    if t is null or not t = any (ok) then perform kt_fail(409, 'An order that is ' || kt_step(o.status::text) || ' can''t become ' || kt_step(coalesce(t, '')) || '.'); end if;
    if o."paymentMethod" <> 'COD' and o."paymentStatus" <> 'PAID' and t <> 'CANCELLED' then perform kt_fail(409, 'This online order hasn''t been paid yet, so it can only be cancelled.'); end if;
    update "Orders" set status = t::"OrderStatus" where id = oid;
    if t = 'CANCELLED' then perform kt_release(oid, 'Cancelled by ' || byn); perform kt_uncoupon(o."couponId"); end if;
    if t = 'DELIVERED' then update "Products" p set "soldCount" = "soldCount" + s.n from (select "productId" pid, sum(quantity) n from "OrderItems" where "orderId" = oid group by 1) s where p.id = s.pid; end if;
    insert into "OrderEvent" ("orderId", message) values (oid, 'Order ' || kt_step(t)); perform kt_log('status', 'order', oid, o.number || ': ' || o.status || ' → ' || t);
  elsif act = 'tracking' then
    t := kt_text(d, 'courier', 80, 'Courier'); c := kt_text(d, 'trackingNumber', 80, 'Tracking number');
    if coalesce(d ->> 'trackingUrl', '') !~ '^(https://\S+)?$' then perform kt_fail(422, 'Please check the highlighted fields.', '{"trackingUrl":"Use an https:// link"}'); end if;
    update "Orders" set courier = t, "trackingNumber" = c, "trackingUrl" = nullif(d ->> 'trackingUrl', '') where id = oid;
    insert into "OrderEvent" ("orderId", message) values (oid, 'Tracking added: ' || t || ' ' || c); perform kt_log('update', 'order', oid, o.number || ': tracking ' || t || ' ' || c);
  elsif act = 'cod-paid' then
    t := kt_text(d, 'reference', 120, 'Reference');
    if o."paymentMethod" <> 'COD' then perform kt_fail(409, 'Online payments are confirmed by the provider and can''t be set by hand.'); end if;
    if o.status in ('CANCELLED', 'PENDING') then perform kt_fail(409, 'Confirm the order before recording its cash.'); end if;
    if o."paymentStatus" <> 'UNPAID' then perform kt_fail(409, 'This order is already settled.'); end if;
    update "Orders" set "paymentStatus" = 'PAID' where id = oid;
    insert into "Payments" ("orderId", provider, "tranId", amount, status, "verifiedAt", raw) values (oid, 'COD', 'COD-' || o.number, o.total, 'SUCCEEDED', now(), jsonb_build_object('recordedBy', byn, 'reference', t));
    insert into "OrderEvent" ("orderId", message) values (oid, 'Cash payment received'); perform kt_log('payment', 'order', oid, o.number || ': cash ' || kt_taka(o.total) || ' recorded (' || t || ')');
  elsif act = 'message' then
    insert into "OrderEvent" ("orderId", message, note) values (oid, kt_text(d, 'message', 800, 'Message'), true); perform kt_log('message', 'order', oid, o.number || ': message sent to the customer');
  elsif act = 'note' then insert into "OrderEvent" ("orderId", message, public) values (oid, byn || ': ' || kt_text(d, 'note', 500, 'Note'), false);
  elsif act = 'edit' then
    if o.status in ('DELIVERED', 'CANCELLED', 'REFUNDED') then perform kt_fail(409, 'A finished order can''t be edited.'); end if;
    ship := coalesce((d ->> 'shipping')::int, o.shipping); if ship not between 0 and 100000 then perform kt_fail(422, 'Please check the highlighted fields.', '{"shipping":"Enter an amount"}'); end if;
    if ship <> o.shipping and (o."paymentMethod" <> 'COD' or o."paymentStatus" <> 'UNPAID') then perform kt_fail(409, 'The delivery charge can only change on an unpaid Cash on Delivery order.', '{"shipping":"Already paid or being paid online"}'); end if;
    if not exists (select 1 from "Districts" where name = d ->> 'district') then perform kt_fail(422, 'Please check the highlighted fields.', '{"district":"Choose a district"}'); end if;
    tot := o.subtotal - o.discount + ship;
    update "Orders" set "customerName" = kt_text(d, 'customerName', 100, 'Name'), phone = kt_mobile(d, 'phone', true), email = kt_email(d, 'email', false), address = kt_text(d, 'address', 300, 'Address'), city = kt_text(d, 'city', 100, 'City'), district = d ->> 'district', shipping = ship, total = tot where id = oid;
    if ship <> o.shipping then insert into "OrderEvent" ("orderId", message) values (oid, 'Delivery charge changed to ' || kt_taka(ship) || '. New total ' || kt_taka(tot)); end if;
    perform kt_log('update', 'order', oid, o.number || ': details edited');
  else perform kt_fail(400, 'Unknown action.'); end if;
  return jsonb_build_object('ok', true);
end $$;
-- Books a refund. For a gateway refund the row is reserved first, then the server function sends the money and finishes or removes it.
create or replace function kt_refund(oid text, amt int, why text, md text, ref text, restock boolean, who text default null) returns text language plpgsql security definer set search_path = public as $$
declare o "Orders"; rest int; rid text;
begin
  if current_setting('role', true) is distinct from 'service_role' then perform kt_need('orders.manage'); perform kt_need('orders.refund'); if md <> 'manual' then perform kt_fail(400, 'Unknown refund type.'); end if; end if;
  select * into o from "Orders" where id = oid for update; if o.id is null then perform kt_fail(404, 'Not found.'); end if;
  if o."paymentStatus" <> 'PAID' then perform kt_fail(409, 'Only a paid order can be refunded.'); end if;
  if amt is null or amt < 1 then perform kt_fail(422, 'Please check the highlighted fields.', '{"amount":"Enter an amount"}'); end if;
  if btrim(coalesce(why, '')) = '' then perform kt_fail(422, 'Please check the highlighted fields.', '{"reason":"Reason is required"}'); end if;
  rest := o.total - coalesce((select sum(amount) from "Refund" where "orderId" = oid), 0);
  if amt > rest then perform kt_fail(400, 'At most ' || kt_taka(rest) || ' can still be refunded.', jsonb_build_object('amount', 'Up to ' || kt_taka(rest))); end if;
  if md = 'manual' and btrim(coalesce(ref, '')) = '' then perform kt_fail(400, 'Enter the transaction reference of the money you sent.', '{"reference":"Required for a manual refund"}'); end if;
  insert into "Refund" ("orderId", amount, reason, mode, reference) values (oid, amt, left(why, 250), md, left(ref, 120)) returning id into rid;
  if md = 'manual' then perform kt_refunded(rid, ref, restock, kt_name()); end if;
  return rid;
end $$;
create or replace function kt_refunded(rid text, ref text, restock boolean, who text) returns void language plpgsql security definer set search_path = public as $$
declare r "Refund"; o "Orders";
begin
  update "Refund" set reference = left(ref, 120) where id = rid returning * into r; select * into o from "Orders" where id = r."orderId" for update;
  if (select sum(amount) from "Refund" where "orderId" = o.id) >= o.total then update "Orders" set "paymentStatus" = 'REFUNDED', status = 'REFUNDED' where id = o.id; end if;
  insert into "OrderEvent" ("orderId", message) values (o.id, 'Refunded ' || kt_taka(r.amount)); if restock then perform kt_release(o.id, 'Returned after refund'); end if;
  insert into "ActivityLogs" ("adminId", action, entity, "entityId", summary, ip) values (kt_staff(), 'refund', 'order', o.id, coalesce(who, '') || ' refunded ' || kt_taka(r.amount) || ' on ' || o.number || ' (' || r.mode || ', ' || ref || ')', kt_ip());
end $$;
create or replace function kt_delete_orders(ids text[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare byn text; o "Orders"; n int := 0; kept text[] := '{}';
begin
  perform kt_need('orders.delete'); byn := kt_name(); if coalesce(cardinality(ids), 0) not between 1 and 100 then perform kt_fail(400, 'Choose at least one order'); end if;
  for o in select * from "Orders" where id = any (ids) for update loop
    if o."paymentStatus" <> 'PAID' and exists (select 1 from "Payments" p where p."orderId" = o.id and p.status = 'INITIATED' and p."createdAt" > now() - interval '2 hours') then kept := kept || (o.number || ' has an online payment in progress. Try again in two hours.'); continue; end if;
    -- Parcels already with the courier or the customer are not on the shelf.
    if o.status not in ('SHIPPED', 'DELIVERED') then perform kt_release(o.id, 'Order ' || o.number || ' deleted by ' || byn); end if;
    if o.status <> 'CANCELLED' then perform kt_uncoupon(o."couponId"); end if;
    perform kt_log('delete', 'order', o.id, 'Deleted ' || kt_sum(o.id)); delete from "Orders" where id = o.id; n := n + 1;
  end loop;
  if n = 0 and cardinality(kept) > 0 then perform kt_fail(409, kept[1]); end if;
  return jsonb_build_object('deleted', n, 'kept', to_jsonb(kept));
end $$;

create or replace function kt_customer(cid text, d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare u "Users"; mail text;
begin
  perform kt_need('customers.manage'); select * into u from "Users" where id = cid; if u.id is null then perform kt_fail(404, 'Not found.'); end if;
  if d ? 'signOut' then delete from auth.sessions where user_id::text = cid and (d ->> 'signOut' = 'all' or id::text = d ->> 'signOut'); perform kt_log('update', 'customer', cid, 'Signed ' || u.email || ' out');
  elsif d ? 'disabled' then update "Users" set disabled = (d ->> 'disabled')::boolean where id = cid; if (d ->> 'disabled')::boolean then delete from auth.sessions where user_id::text = cid and not exists (select 1 from "AdminUsers" where id = cid); end if; perform kt_log('update', 'customer', cid, case when (d ->> 'disabled')::boolean then 'Disabled ' else 'Enabled ' end || u.email);
  elsif d ? 'staffNote' then update "Users" set "staffNote" = left(btrim(d ->> 'staffNote'), 2000) where id = cid; perform kt_log('update', 'customer', cid, 'Edited ' || u.email);
  elsif d ? 'delete' then
    delete from "SignIn" where "userId" = cid; delete from "PushSub" where "userId" = cid and "adminId" is null; delete from "Users" where id = cid;
    -- Someone who is also staff keeps the login for the admin page.
    delete from auth.users where id::text = cid and not exists (select 1 from "AdminUsers" where id = cid); perform kt_log('delete', 'customer', cid, 'Deleted the account ' || u.email);
  else
    mail := kt_email(d, 'email', true);
    if mail <> u.email then
      if exists (select 1 from "AdminUsers" where id = cid) then perform kt_fail(409, 'This person is also staff. Change the email under Admin users.'); end if;
      if exists (select 1 from auth.users where lower(email) = mail) then perform kt_fail(409, 'That email is already in use.', '{"email":"Already in use"}'); end if;
      update auth.users set email = mail where id::text = cid; update auth.identities set identity_data = identity_data || jsonb_build_object('email', mail) where user_id::text = cid and provider = 'email';
    end if;
    update "Users" set name = kt_text(d, 'name', 100, 'Name'), email = mail, phone = nullif(kt_mobile(d, 'phone', false), '') where id = cid; perform kt_log('update', 'customer', cid, 'Edited ' || mail);
  end if;
end $$;
create or replace function kt_devices(who text default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if who is null then perform kt_need('staff.manage'); else perform kt_need('customers.view'); if exists (select 1 from "AdminUsers" where id = who) and not kt_can('staff.manage') then return '[]'; end if; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x."seenAt" desc), '[]') from (select s.id::text id, host(s.ip) ip, s.user_agent agent, coalesce(s.refreshed_at at time zone 'UTC', s.created_at) "seenAt", jsonb_build_object('name', a.name, 'email', a.email) admin from auth.sessions s left join "AdminUsers" a on a.id = s.user_id::text where case when who is null then a.id is not null else s.user_id::text = who end and (s.not_after is null or s.not_after > now()) limit 100) x);
end $$;
create or replace function kt_seen(ids text[]) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform kt_need('customers.view'); return (select coalesce(jsonb_object_agg(uid, jsonb_build_object('ip', ip, 'seenAt', at)), '{}') from (select distinct on (s.user_id) s.user_id::text uid, host(s.ip) ip, coalesce(s.refreshed_at at time zone 'UTC', s.created_at) at from auth.sessions s where s.user_id::text = any (ids) order by s.user_id, 3 desc) x); end $$;
create or replace function kt_active() returns int language sql stable security definer set search_path = public as $$ select count(distinct s.user_id)::int from auth.sessions s join "Users" u on u.id = s.user_id::text where kt_can('customers.view') and coalesce(s.refreshed_at at time zone 'UTC', s.created_at) > now() - interval '1 hour' $$;
create or replace function kt_signout_staff(sid text) returns void language plpgsql security definer set search_path = public as $$
declare u text; begin perform kt_need('staff.manage'); select user_id::text into u from auth.sessions where id::text = sid; if not exists (select 1 from "AdminUsers" where id = u) then perform kt_fail(404, 'Not found.'); end if; delete from auth.sessions where id::text = sid; perform kt_log('update', 'admin', u, 'Signed out a device of ' || (select email from "AdminUsers" where id = u)); end $$;
create or replace function kt_block(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare k text := d ->> 'kind'; v text := btrim(coalesce(d ->> 'value', '')); days int := coalesce((d ->> 'days')::int, 0);
begin
  perform kt_need('customers.manage');
  if k = 'IP' then
    begin v := host(v::inet); exception when others then perform kt_fail(400, 'Please check the highlighted fields.', '{"value":"Enter an IP address such as 103.4.145.2"}'); end;
    if v = kt_ip() then perform kt_fail(400, 'That is your own address. Blocking it would close the store to you.', '{"value":"Your own address"}'); end if;
  elsif k = 'PHONE' then v := kt_mobile(jsonb_build_object('value', v), 'value', true); elsif k = 'EMAIL' then v := kt_email(jsonb_build_object('value', v), 'value', true); else perform kt_fail(400, 'Unknown kind.'); end if;
  insert into "Block" (kind, value, reason, "expiresAt") values (k, v, left(coalesce(d ->> 'reason', ''), 200), case when days > 0 then now() + make_interval(days => least(days, 3650)) end) on conflict (kind, value) do update set reason = excluded.reason, "expiresAt" = excluded."expiresAt";
  delete from auth.sessions s where not exists (select 1 from "AdminUsers" a where a.id = s.user_id::text) and case k when 'IP' then host(s.ip) = v else s.user_id::text in (select id from "Users" where case k when 'PHONE' then phone = v else email = v end) end;
  perform kt_log('block', 'security', null, 'Blocked ' || lower(k) || ' ' || v);
end $$;
create or replace function kt_unblock(bid text) returns void language plpgsql security definer set search_path = public as $$
declare b "Block"; begin perform kt_need('customers.manage'); delete from "Block" where id = bid returning * into b; perform kt_log('unblock', 'security', null, 'Unblocked ' || lower(b.kind) || ' ' || b.value); end $$;

create or replace function kt_grant(rid text) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from "Roles" where id = rid) then perform kt_fail(422, 'Please check the highlighted fields.', '{"roleId":"Choose a role"}'); end if;
  if exists (select 1 from "Permissions" p where (exists (select 1 from "Roles" where id = rid and system) or exists (select 1 from "_PermissionToRole" x where x."A" = p.id and x."B" = rid)) and not kt_can(p.key)) then perform kt_fail(400, 'That role has more access than yours.', '{"roleId":"Choose another role"}'); end if;
end $$;
create or replace function kt_save_staff(d jsonb) returns void language plpgsql security definer set search_path = public, extensions as $$
declare me text := kt_need('staff.manage'); t "AdminUsers"; mail text := kt_email(d, 'email', true); nm text := kt_text(d, 'name', 100, 'Name'); rid text := d ->> 'roleId'; act boolean := coalesce((d ->> 'active')::boolean, true); pw text := coalesce(d ->> 'password', ''); u text; own text := (select id from "Roles" where system limit 1);
begin
  perform kt_grant(rid);
  if pw <> '' and length(pw) < 10 then perform kt_fail(422, 'Please check the highlighted fields.', '{"password":"Use at least 10 characters"}'); end if;
  if d ->> 'id' is null then
    select id::text into u from auth.users where lower(email) = mail; if u is null then perform kt_fail(409, 'The login could not be created. Check that sign-ups are allowed under Supabase, Authentication, Providers.'); end if;
    if exists (select 1 from "AdminUsers" where id = u) then perform kt_fail(409, 'This person is already staff.', '{"email":"Already staff"}'); end if;
    if pw = '' then perform kt_fail(422, 'Please check the highlighted fields.', '{"password":"Use at least 10 characters"}'); end if;
    insert into "AdminUsers" (id, email, name, "roleId", active) values (u, mail, nm, rid, act); perform kt_log('create', 'admin', u, 'Added admin ' || mail);
  else
    u := d ->> 'id'; select * into t from "AdminUsers" where id = u; if t.id is null then perform kt_fail(404, 'Not found.'); end if; perform kt_grant(t."roleId");
    if t."roleId" = own and (not act or rid <> own) and not exists (select 1 from "AdminUsers" where "roleId" = own and active and id <> u) then perform kt_fail(400, 'At least one active Owner must remain.'); end if;
    if mail <> t.email then
      if exists (select 1 from auth.users where lower(email) = mail) then perform kt_fail(409, 'That email is already in use.', '{"email":"Already in use"}'); end if;
      update auth.users set email = mail where id::text = u; update auth.identities set identity_data = identity_data || jsonb_build_object('email', mail) where user_id::text = u and provider = 'email';
    end if;
    update "AdminUsers" set name = nm, email = mail, "roleId" = rid, active = act where id = u; perform kt_log('update', 'admin', u, 'Updated admin ' || mail);
  end if;
  -- The password is set here as well, so someone who registered this address earlier can't get in with theirs.
  if pw <> '' then update auth.users set encrypted_password = crypt(pw, gen_salt('bf')), email_confirmed_at = coalesce(email_confirmed_at, now()) where id::text = u; end if;
  if (pw <> '' or not act) and u <> me then delete from auth.sessions where user_id::text = u; end if;
end $$;
create or replace function kt_drop_staff(sid text) returns void language plpgsql security definer set search_path = public as $$
declare me text := kt_need('staff.manage'); t "AdminUsers"; begin
  if sid = me then perform kt_fail(400, 'You can''t delete your own account.'); end if; select * into t from "AdminUsers" where id = sid; perform kt_grant(t."roleId");
  if exists (select 1 from "Roles" where id = t."roleId" and system) and not exists (select 1 from "AdminUsers" a where a."roleId" = t."roleId" and a.active and a.id <> sid) then perform kt_fail(400, 'At least one active Owner must remain.'); end if;
  delete from "AdminUsers" where id = sid; delete from auth.sessions where user_id::text = sid; delete from auth.users where id::text = sid and not exists (select 1 from "Users" where id = sid); perform kt_log('delete', 'admin', sid, 'Removed admin ' || t.email);
end $$;
create or replace function kt_save_role(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare rid text := d ->> 'id'; nm text := kt_text(d, 'name', 60, 'Name'); k text;
begin
  perform kt_need('staff.manage'); if coalesce(jsonb_array_length(d -> 'permissions'), 0) = 0 then perform kt_fail(422, 'Please check the highlighted fields.', '{"permissions":"Choose at least one permission"}'); end if;
  for k in select jsonb_array_elements_text(d -> 'permissions') loop if not kt_can(k) then perform kt_fail(400, 'You can only grant permissions you hold yourself.'); end if; end loop;
  if rid is not null then
    if exists (select 1 from "Roles" where id = rid and system) then perform kt_fail(400, 'The Owner role can''t be changed.'); end if; perform kt_grant(rid);
    update "Roles" set name = nm, description = left(coalesce(d ->> 'description', ''), 200) where id = rid; delete from "_PermissionToRole" where "B" = rid;
  else insert into "Roles" (name, description) values (nm, left(coalesce(d ->> 'description', ''), 200)) returning id into rid; end if;
  insert into "_PermissionToRole" ("A", "B") select id, rid from "Permissions" where d -> 'permissions' ? key; perform kt_log('update', 'role', rid, 'Saved role “' || nm || '”');
exception when unique_violation then perform kt_fail(409, 'That name is already in use.', '{"name":"Already in use"}'); end $$;
create or replace function kt_drop_role(rid text) returns void language plpgsql security definer set search_path = public as $$
declare r "Roles"; begin perform kt_need('staff.manage'); select * into r from "Roles" where id = rid; if r.system then perform kt_fail(400, 'The Owner role can''t be deleted.'); end if; if exists (select 1 from "AdminUsers" where "roleId" = rid) then perform kt_fail(400, 'Move this role''s admins to another role first.'); end if; delete from "Roles" where id = rid; perform kt_log('delete', 'role', rid, 'Deleted role “' || r.name || '”'); end $$;

-- ───────────── Catalogue and pages ─────────────
create or replace function kt_save_product(pid text, d jsonb) returns text language plpgsql security definer set search_path = public as $$
declare v jsonb; vid text; n int := 0; isnew boolean := pid is null; keep text[]; byn text; sale int := (d ->> 'salePrice')::int; pr int := (d ->> 'price')::int;
begin
  perform kt_need('products.manage'); byn := kt_name();
  if pr is null or pr < 1 or sale >= pr or sale < 1 then perform kt_fail(422, 'Please check the highlighted fields.', '{"price":"Check the prices"}'); end if;
  if coalesce(jsonb_array_length(d -> 'variants'), 0) = 0 then perform kt_fail(422, 'Please check the highlighted fields.', '{"variants":"Add at least one variant"}'); end if;
  if isnew then insert into "Products" (slug, name, "brandId", price, "effectivePrice") values (d ->> 'slug', d ->> 'name', d ->> 'brandId', pr, coalesce(sale, pr)) returning id into pid; end if;
  update "Products" set slug = d ->> 'slug', name = kt_text(d, 'name', 160, 'Name'), "brandId" = d ->> 'brandId', tagline = coalesce(d ->> 'tagline', ''), description = coalesce(d ->> 'description', ''), benefits = array(select jsonb_array_elements_text(d -> 'benefits')), "skinTypes" = array(select jsonb_array_elements_text(d -> 'skinTypes')), "howToUse" = coalesce(d ->> 'howToUse', ''),
    price = pr, "salePrice" = sale, "effectivePrice" = coalesce(sale, pr), status = (d ->> 'status')::"PublishStatus", featured = (d ->> 'featured')::boolean, "modelShape" = d ->> 'modelShape', "modelTint" = d ->> 'modelTint', "modelCap" = d ->> 'modelCap', "modelUrl" = d ->> 'modelUrl', "model3dId" = d ->> 'model3dId', "videoUrl" = d ->> 'videoUrl', "seoTitle" = d ->> 'seoTitle', "seoDescription" = d ->> 'seoDescription' where id = pid;
  if not found then perform kt_fail(404, 'Not found.'); end if;
  delete from "_CategoryToProduct" where "B" = pid; insert into "_CategoryToProduct" ("A", "B") select distinct x, pid from jsonb_array_elements_text(d -> 'categoryIds') x;
  delete from "ProductImages" where "productId" = pid; insert into "ProductImages" ("productId", url, alt, sort) select pid, x ->> 'url', coalesce(x ->> 'alt', ''), o - 1 from jsonb_array_elements(d -> 'images') with ordinality t(x, o);
  delete from "ProductIngredient" where "productId" = pid; insert into "ProductIngredient" ("productId", "ingredientId", sort) select pid, x, o - 1 from jsonb_array_elements_text(d -> 'ingredientIds') with ordinality t(x, o);
  keep := array(select x ->> 'id' from jsonb_array_elements(d -> 'variants') x where x ->> 'id' is not null); delete from "ProductVariants" where "productId" = pid and not id = any (keep);
  for v in select * from jsonb_array_elements(d -> 'variants') loop
    vid := v ->> 'id';
    if coalesce(sale, pr) + (v ->> 'priceDelta')::int < 1 then perform kt_fail(422, 'Please check the highlighted fields.', '{"variants":"A variant''s price is zero or less"}'); end if;
    if vid is not null then
      update "ProductVariants" set name = v ->> 'name', sku = v ->> 'sku', "priceDelta" = (v ->> 'priceDelta')::int, swatch = v ->> 'swatch', active = (v ->> 'active')::boolean, sort = n where id = vid and "productId" = pid; if not found then perform kt_fail(400, 'A variant no longer exists. Refresh and try again.'); end if;
      -- Stock of an existing variant changes on the Inventory page, so an open form can't overwrite live sales.
      update "Inventory" set "lowStock" = (v ->> 'lowStock')::int where "variantId" = vid;
    else
      insert into "ProductVariants" ("productId", name, sku, "priceDelta", swatch, active, sort) values (pid, v ->> 'name', v ->> 'sku', (v ->> 'priceDelta')::int, v ->> 'swatch', (v ->> 'active')::boolean, n) returning id into vid;
      insert into "Inventory" ("variantId", quantity, "lowStock") values (vid, greatest(0, (v ->> 'stock')::int), (v ->> 'lowStock')::int);
      if (v ->> 'stock')::int > 0 then insert into "InventoryMovement" ("variantId", change, reason) values (vid, (v ->> 'stock')::int, 'Opening stock by ' || byn); end if;
    end if; n := n + 1;
  end loop;
  perform kt_log(case when isnew then 'create' else 'update' end, 'product', pid, case when isnew then 'Created' else 'Updated' end || ' product “' || (d ->> 'name') || '”'); return pid;
exception when unique_violation then perform kt_fail(409, 'That value is already in use.', case when sqlerrm like '%sku%' then '{"variants":"This SKU is already in use"}'::jsonb else '{"slug":"Already in use"}'::jsonb end); return null; end $$;
create or replace function kt_flag_product(pid text, d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare nm text; begin perform kt_need('products.manage'); update "Products" set status = coalesce((d ->> 'status')::"PublishStatus", status), featured = coalesce((d ->> 'featured')::boolean, featured) where id = pid returning name into nm; perform kt_log('update', 'product', pid, 'Changed “' || nm || '”: ' || (d #>> '{}')); end $$;
create or replace function kt_drop_product(pid text) returns void language plpgsql security definer set search_path = public as $$ declare nm text; begin perform kt_need('products.delete'); delete from "Products" where id = pid returning name into nm; perform kt_log('delete', 'product', pid, 'Deleted product “' || nm || '”'); end $$;
create or replace function kt_stock(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare c int := (d ->> 'change')::int; v text := d ->> 'variantId'; begin
  perform kt_need('inventory.manage'); if c is null or abs(c) > 100000 then perform kt_fail(422, 'Please check the highlighted fields.', '{"change":"Enter a number"}'); end if;
  if d ->> 'lowStock' is not null then update "Inventory" set "lowStock" = greatest(0, (d ->> 'lowStock')::int) where "variantId" = v; end if; if c = 0 then return; end if;
  update "Inventory" set quantity = quantity + c where "variantId" = v and quantity + c >= 0; if not found then perform kt_fail(409, 'That would take stock below zero.'); end if;
  insert into "InventoryMovement" ("variantId", change, reason) values (v, c, coalesce(nullif(left(btrim(d ->> 'reason'), 200), ''), 'Adjusted by ' || kt_name()));
  perform kt_log('update', 'inventory', v, (select p.name || ' (' || x.name || '): ' from "ProductVariants" x join "Products" p on p.id = x."productId" where x.id = v) || to_char(c, 'FMSG999999'));
end $$;
create or replace function kt_moderate(rid text, st text) returns void language plpgsql security definer set search_path = public as $$
declare r "Reviews"; begin perform kt_need('reviews.manage'); update "Reviews" set status = st::"ReviewStatus" where id = rid returning * into r; perform kt_rating(r."productId"); perform kt_log('moderate', 'review', rid, st || ' review by ' || r."authorName"); end $$;
create or replace function kt_save_setting(k text, v jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  perform kt_need(case when k in ('content', 'labels', 'i18n') then 'content.manage' when k in ('popup', 'alerts') then 'marketing.manage' when k = 'reviews' then 'reviews.manage' else 'settings.manage' end); if k = 'gateways' or jsonb_typeof(v) <> 'object' then perform kt_fail(400, 'Unknown setting.'); end if;
  insert into "Settings" (key, value) values (k, v) on conflict (key) do update set value = excluded.value, "updatedAt" = now(); perform kt_log('update', 'settings', k, 'Updated ' || k || ' settings');
end $$;
create or replace function kt_order_sections(ids text[]) returns void language plpgsql security definer set search_path = public as $$ begin perform kt_need('content.manage'); update "HomepageSections" h set sort = x.o - 1 from unnest(ids) with ordinality x(id, o) where h.id = x.id; perform kt_log('reorder', 'homepage', null, 'Reordered homepage sections'); end $$;
create or replace function kt_save_model(mid text, d jsonb) returns text language plpgsql security definer set search_path = public as $$
declare ids text[] := array(select jsonb_array_elements_text(d -> 'productIds')); h text; r "Models3D"; cols text := 'name, shape, tint, cap, url, "labelTitle", "labelBrand", "labelImage", scale, "rotX", "rotY", "rotZ", "offsetY", light, spin, bg, spots, poster';
begin
  perform kt_need('content.manage'); r := jsonb_populate_record(null::"Models3D", d - array['productIds', 'hero', 'id']);
  if mid is null then insert into "Models3D" (name) values (d ->> 'name') returning id into mid; end if;
  execute format('update "Models3D" set (%s) = (select %s from (select ($1).*) q), "updatedAt" = now() where id = $2', cols, cols) using r, mid; if not found and mid is null then perform kt_fail(404, 'Not found.'); end if;
  update "Products" set "model3dId" = null where "model3dId" = mid and not id = any (ids); update "Products" set "model3dId" = mid where id = any (ids);
  if (d ->> 'hero')::boolean then
    if not exists (select 1 from "HomepageSections" where type = 'HERO') then update "HomepageSections" set sort = sort + 1 where id is not null; insert into "HomepageSections" (type, label, sort, content) values ('HERO', 'Hero', 0, '{"title":"THE ART OF\nKOREAN BEAUTY","body":"Discover the science of Korean skincare.","ctaLabel":"SHOP NOW","ctaHref":"/shop","products":[],"chapters":[],"image":"/scenes/hero-bottle.webp"}'); end if;
    if not exists (select 1 from "HomepageSections" where type = 'HERO' and content ->> 'model' = mid) then select id into h from "HomepageSections" where type = 'HERO' order by enabled desc, sort limit 1; update "HomepageSections" set content = content || jsonb_build_object('model', mid) where id = h; end if;
  else update "HomepageSections" set content = content || '{"model":null}' where type = 'HERO' and content ->> 'model' = mid; end if;
  perform kt_log('update', 'model3d', mid, 'Saved 3D model “' || (d ->> 'name') || '”'); return mid;
end $$;
create or replace function kt_drop_model(mid text) returns void language plpgsql security definer set search_path = public as $$
declare nm text; begin
  perform kt_need('content.manage'); update "HomepageSections" set content = content || '{"model":null}' where content ->> 'model' = mid; update "HomepageSections" set content = jsonb_set(content, '{models}', (content -> 'models') - mid) where content -> 'models' ? mid;
  delete from "Models3D" where id = mid returning name into nm; perform kt_log('delete', 'model3d', mid, 'Deleted 3D model “' || nm || '”');
end $$;
-- Puts one file in place of another, or takes it away, everywhere the store uses it.
create or replace function kt_swap(a text, b text, st jsonb) returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; k int; x text := to_jsonb(a)::text; y text := coalesce(to_jsonb(b)::text, 'null'); s record; t text[];
begin
  perform kt_need('content.manage');
  update "HomepageSections" set content = replace(content::text, x, y)::jsonb where position(x in content::text) > 0; get diagnostics k = row_count; n := n + k;
  for s in select key, value from jsonb_each(st) where key in ('brand', 'content', 'seo', 'popup', 'display') loop if position(x in (s.value - 'hiddenPhotos')::text) > 0 then insert into "Settings" (key, value) values (s.key, replace((s.value - 'hiddenPhotos')::text, x, case when s.key = 'seo' and b is null then '""' else y end)::jsonb || case when s.value ? 'hiddenPhotos' then jsonb_build_object('hiddenPhotos', s.value -> 'hiddenPhotos') else '{}' end) on conflict (key) do update set value = excluded.value; n := n + 1; end if; end loop;
  foreach t slice 1 in array array[['Banners', 'image'], ['Categories', 'image'], ['Ingredients', 'image'], ['Brands', 'logo'], ['BlogPosts', 'cover'], ['Models3D', 'labelImage'], ['Campaign', 'image']] loop execute format('update %I set %I = $1 where %I = $2', t[1], t[2], t[2]) using b, a; get diagnostics k = row_count; n := n + k; end loop;
  if b is null then delete from "ProductImages" where url = a; else update "ProductImages" set url = b where url = a; end if; get diagnostics k = row_count; perform kt_log('update', 'media', null, 'Replaced ' || a); return n + k;
end $$;
create or replace function kt_used(u text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from "ProductImages" where url = u) or exists (select 1 from "Banners" where image = u) or exists (select 1 from "Categories" where image = u) or exists (select 1 from "BlogPosts" where cover = u) or exists (select 1 from "Products" where u in ("videoUrl", "modelUrl")) or exists (select 1 from "Models3D" where u in (url, "labelImage", poster)) or exists (select 1 from "Brands" where logo = u) or exists (select 1 from "Ingredients" where image = u) or exists (select 1 from "Settings" where position(u in value::text) > 0) or exists (select 1 from "HomepageSections" where position(u in content::text) > 0) $$;
create or replace function kt_clear_demo() returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; b int; c int; p text; begin
  perform kt_need('settings.manage'); perform kt_need('products.delete'); delete from "Reviews" where "isDemo"; get diagnostics a = row_count; delete from "Orders" where "isDemo"; get diagnostics b = row_count; delete from "Products" where "isDemo"; get diagnostics c = row_count;
  for p in select id from "Products" loop perform kt_rating(p); end loop; perform kt_log('delete', 'demo', null, 'Deleted demo content'); return jsonb_build_object('products', c, 'reviews', a, 'orders', b);
end $$;

-- ───────────── Visitors ─────────────
create or replace function kt_visit(d jsonb) returns void language plpgsql security definer set search_path = public as $$
declare v text := d ->> 'v'; p text := left(coalesce(nullif(d ->> 'path', ''), '/'), 200); t text := left(coalesce(d ->> 'title', ''), 160); s text := left(coalesce(d ->> 'source', ''), 60); a text := coalesce(left(kt_head('user-agent'), 300), ''); beat boolean := coalesce((d ->> 'beat')::boolean, false);
begin
  -- Search engines and link previews are not visitors.
  if v is null or v !~ '^[a-z0-9]{16,40}$' or p !~ '^/' or a ~* '(bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor)' then return; end if;
  perform kt_rate('visit:' || kt_ip(), 900, 60);
  insert into "Visitors" (id, path, title, views, agent, country, source, "userId") values (v, p, t, case when beat then 0 else 1 end, a, kt_country(), s, kt_uid())
  on conflict (id) do update set "seenAt" = now(), path = case when p = '/qr' then "Visitors".path else p end, title = case when p = '/qr' then "Visitors".title else t end, views = "Visitors".views + case when beat then 0 else 1 end, agent = a, country = coalesce(kt_country(), "Visitors".country), source = case when s <> '' then s else "Visitors".source end, "userId" = coalesce(kt_uid(), "Visitors"."userId");
  if not beat then insert into "PageViews" (visitor, path, title, source) values (v, p, t, s); end if;
  if random() < 0.002 then delete from "PageViews" where at < now() - interval '400 days'; delete from "Visitors" where "seenAt" < now() - interval '400 days'; end if;
end $$;
create or replace function kt_online() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform kt_need('dashboard.view'); return (with o as (select * from "Visitors" where "seenAt" > now() - interval '50 seconds') select jsonb_build_object('now', (select count(*) from o), 'pages', (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select path, max(title) title, count(*)::int n from o group by path order by 3 desc, 1 limit 50) z))); end $$;
create or replace function kt_visitors(days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d0 date := (now() at time zone 'Asia/Dhaka')::date; since timestamptz; today timestamptz := d0::timestamp at time zone 'Asia/Dhaka';
begin
  perform kt_need('dashboard.view'); days := greatest(1, least(365, days)); since := (d0 - (days - 1))::timestamp at time zone 'Asia/Dhaka';
  return jsonb_build_object(
    'all', (select jsonb_build_object('people', (select count(*) from "Visitors"), 'views', (select count(*) from "PageViews" where path <> '/qr'))),
    'today', (select jsonb_build_object('people', count(distinct visitor), 'views', count(*)) from "PageViews" where at >= today and path <> '/qr'),
    'range', (select jsonb_build_object('people', count(distinct visitor), 'views', count(*)) from "PageViews" where at >= since and path <> '/qr'),
    'days', (select jsonb_agg(to_jsonb(z) order by z.day) from (select to_char(g, 'YYYY-MM-DD') as day, count(distinct w.visitor) filter (where w.path <> '/qr') as people, count(w.id) filter (where w.path = '/qr') as qr from generate_series(d0 - (days - 1), d0, interval '1 day') g left join "PageViews" w on w.at >= since and (w.at at time zone 'Asia/Dhaka')::date = g::date group by g) z),
    'pages', (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select path, (array_agg(title order by at desc))[1] title, count(*)::int views, count(distinct visitor)::int people from "PageViews" where at >= since and path <> '/qr' group by path order by 4 desc, 3 desc limit 60) z),
    'qr', (select jsonb_build_object('scans', count(*), 'people', count(distinct visitor), 'today', count(*) filter (where at >= today), 'range', count(*) filter (where at >= since), 'last', max(at)) from "PageViews" where path = '/qr'),
    'recent', (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select v.id, v."seenAt", v."firstAt", v.views, v.agent, v.country, v.source, v."seenAt" > now() - interval '50 seconds' as online, u.name, u.id as customer, (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select path, title, at from "PageViews" where visitor = v.id order by at desc limit 15) q) as trail from "Visitors" v left join "Users" u on u.id = v."userId" order by v."seenAt" desc limit 40) z));
end $$;

-- Visitors by country, and with a code the people from there. '' stands for visitors whose country is not known.
create or replace function kt_countries(days int, cc text default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare since timestamptz;
begin
  perform kt_need('dashboard.view'); days := greatest(1, least(365, days)); since := ((now() at time zone 'Asia/Dhaka')::date - (days - 1))::timestamp at time zone 'Asia/Dhaka';
  return jsonb_build_object(
    'rows', (with w as (select visitor, count(*) n, max(at) last from "PageViews" where at >= since and path <> '/qr' group by visitor)
      select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select coalesce(v.country, '') as code, count(*)::int people, sum(w.n)::int views, (count(*) filter (where v.views <= 1))::int single, max(w.last) as last from w join "Visitors" v on v.id = w.visitor group by 1 order by 2 desc, 3 desc, 1) z),
    'people', case when cc is null then null else (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select v.id, v."seenAt", v."firstAt", v.views, v.agent, v.country, v.source, v."seenAt" > now() - interval '50 seconds' as online, u.name, u.id as customer, (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select path, title, at from "PageViews" where visitor = v.id order by at desc limit 15) q) as trail from "Visitors" v left join "Users" u on u.id = v."userId" where coalesce(v.country, '') = upper(cc) and exists (select 1 from "PageViews" p where p.visitor = v.id and p.at >= since and p.path <> '/qr') order by v."seenAt" desc limit 100) z) end);
end $$;

-- ───────────── Reports ─────────────
create or replace function kt_sales(days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform kt_need('dashboard.view'); return (with d as (select generate_series((now() at time zone 'Asia/Dhaka')::date - (days - 1), (now() at time zone 'Asia/Dhaka')::date, '1 day')::date as day),
  o as (select ("createdAt" at time zone 'Asia/Dhaka')::date as day, status, "paymentStatus", total - coalesce((select sum(r.amount) from "Refund" r where r."orderId" = x.id), 0) as net from "Orders" x where "createdAt" > now() - make_interval(days => days + 1))
  select jsonb_agg(to_jsonb(z) order by z.day) from (select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(sum(o.net) filter (where o."paymentStatus" = 'PAID'), 0) as revenue, count(o.*) filter (where o.status <> 'CANCELLED') as orders from d left join o on o.day = d.day group by d.day) z); end $$;
create or replace function kt_totals() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform kt_need('dashboard.view'); return jsonb_build_object('revenue', (select coalesce(sum(total), 0) from "Orders" where "paymentStatus" = 'PAID') - (select coalesce(sum(r.amount), 0) from "Refund" r join "Orders" o on o.id = r."orderId" where o."paymentStatus" = 'PAID'), 'paidOrders', (select count(*) from "Orders" where "paymentStatus" = 'PAID'), 'due', (select coalesce(sum(total), 0) from "Orders" where "paymentMethod" = 'COD' and "paymentStatus" = 'UNPAID' and status not in ('CANCELLED', 'REFUNDED')), 'products', (select count(*) from "Products"), 'customers', (select count(*) from "Users"), 'orders', (select count(*) from "Orders"), 'pending', (select count(*) from "Orders" where status = 'PENDING'), 'completed', (select count(*) from "Orders" where status = 'DELIVERED'), 'byStatus', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from "Orders" group by 1) s)); end $$;
create or replace function kt_group(kind text, days int, take int default 8) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform kt_need('dashboard.view'); return (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (
  select name, sum(units)::int units, sum(revenue)::int revenue from (
    select case kind when 'product' then i.name else i."brandName" end as name, i.quantity units, i.quantity * i."unitPrice" revenue from "OrderItems" i join "Orders" o on o.id = i."orderId" where kind in ('product', 'brand') and o.status not in ('CANCELLED', 'REFUNDED') and o."createdAt" > now() - make_interval(days => days)
    union all select case kind when 'district' then district else "paymentMethod"::text end, 1, total from "Orders" where kind in ('district', 'method') and status not in ('CANCELLED', 'REFUNDED') and "createdAt" > now() - make_interval(days => days)) q group by name order by 3 desc limit take) z); end $$;
create or replace function kt_low(take int default 8) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin perform kt_need(''); return (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select v.id as "variantId", p.name as product, v.name as variant, v.sku, i.quantity from "Inventory" i join "ProductVariants" v on v.id = i."variantId" join "Products" p on p.id = v."productId" where i.quantity <= i."lowStock" and v.active order by i.quantity limit take) z); end $$;

create or replace function kt_inventory(q text, low text, take int, skip int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare w text := '%' || replace(replace(replace(coalesce(q, ''), '\', '\\'), '%', '\%'), '_', '\_') || '%'; begin perform kt_need('inventory.manage');
  return (with a as (select v.id, p.id as pid, p.name as product, v.name as variant, v.sku, i.quantity, i."lowStock" from "Inventory" i join "ProductVariants" v on v.id = i."variantId" join "Products" p on p.id = v."productId" where (p.name ilike w or v.sku ilike w) and (low <> '1' or i.quantity <= i."lowStock") and (low <> '0' or i.quantity = 0))
  select jsonb_build_object('n', (select count(*) from a), 'rows', (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select * from a order by quantity, sku limit take offset skip) z))); end $$;

-- ───────────── Only for the server function (payments, email, notifications) ─────────────
create or replace function kt_settle(tran text, prov text, v jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare p "Payments"; o "Orders"; link text; dup boolean;
begin
  select * into p from "Payments" where "tranId" = tran for update; if p.id is null or p.provider::text <> prov then return null; end if; select * into o from "Orders" where id = p."orderId" for update; link := '/admin/orders/' || o.id;
  if p.status = 'SUCCEEDED' then return jsonb_build_object('number', o.number, 'key', o."accessToken", 'id', o.id, 'won', false); end if;
  if not coalesce((v ->> 'ok')::boolean, false) or v ->> 'tranId' is distinct from p."tranId" or v ->> 'currency' is distinct from 'BDT' or (abs((v ->> 'amount')::numeric - p.amount) < 0.01) is not true then
    if (v ->> 'ok')::boolean then perform kt_note('PAYMENT', 'Payment mismatch on ' || o.number, 'The provider reported ' || coalesce(v ->> 'amount', '?') || ' ' || coalesce(v ->> 'currency', '?') || '; we expected ' || p.amount || ' BDT. The order was not marked paid.', link); end if;
    update "Payments" set status = 'FAILED', raw = v where id = p.id; update "Orders" set "paymentStatus" = 'FAILED' where id = o.id and "paymentStatus" = 'UNPAID';
    return jsonb_build_object('number', o.number, 'key', o."accessToken", 'id', o.id, 'won', false);
  end if;
  dup := o."paymentStatus" = 'PAID'; update "Payments" set status = 'SUCCEEDED', "gatewayTrx" = v ->> 'gatewayTrx', "verifiedAt" = now(), raw = v -> 'raw' where id = p.id;
  if not dup then update "Orders" set "paymentStatus" = 'PAID', "expiresAt" = null, status = case when status = 'PENDING' then 'CONFIRMED' else status end where id = o.id; end if;
  insert into "OrderEvent" ("orderId", message) values (o.id, case when dup then 'A second payment was received and will be refunded' else 'Payment verified' end);
  if dup then perform kt_note('PAYMENT', 'Double payment on ' || o.number, 'The customer paid twice. Refund the extra payment from the provider''s merchant panel.', link);
  elsif o.status = 'CANCELLED' then perform kt_note('PAYMENT', 'Late payment on cancelled ' || o.number, 'The money arrived after the order was cancelled and its stock released. Refund it or contact the customer.', link);
  else perform kt_announce(o.id); end if;
  return jsonb_build_object('number', o.number, 'key', o."accessToken", 'id', o.id, 'won', not dup and o.status <> 'CANCELLED');
end $$;

-- ───────────── Changes that write their own history line ─────────────
create or replace function kt_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin perform kt_log(case tg_op when 'INSERT' then 'create' when 'UPDATE' then 'update' else 'delete' end, tg_argv[0], r ->> 'id', case tg_op when 'INSERT' then 'Created ' when 'UPDATE' then 'Updated ' else 'Deleted ' end || tg_argv[0] || ' “' || coalesce(r ->> tg_argv[1], '') || '”'); return null; end $$;
create or replace function kt_touch() returns trigger language plpgsql as $$ begin new."updatedAt" := now(); return new; end $$;
do $$ declare x text[]; t text; begin
  foreach x slice 1 in array array[['Categories', 'category', 'name'], ['Brands', 'brand', 'name'], ['Ingredients', 'ingredient', 'name'], ['Coupons', 'coupon', 'code'], ['Banners', 'banner', 'title'], ['BlogPosts', 'post', 'title'], ['ShippingZone', 'zone', 'name'], ['MediaAsset', 'media', 'name']] loop
    execute format('drop trigger if exists kt_audit on %I', x[1]); execute format('create trigger kt_audit after insert or update or delete on %I for each row when (pg_trigger_depth() = 0) execute function kt_audit(%L, %L)', x[1], x[2], x[3]); end loop;
  foreach t in array array['Products', 'Orders', 'HomepageSections', 'BlogPosts', 'Models3D', 'Payments', 'Inventory', 'Users'] loop execute format('drop trigger if exists kt_touch on %I', t); execute format('create trigger kt_touch before update on %I for each row execute function kt_touch()', t); end loop;
end $$;

-- ───────────── Who may read and write which table ─────────────
do $$ declare t text; p record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table %I enable row level security', t); end loop;
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'kt %' loop execute format('drop policy %I on %I', p.policyname, p.tablename); end loop;
end $$;
do $$ declare x text[]; begin
  -- table, what everyone may read, what staff may read, who may write
  foreach x slice 1 in array array[
    ['Categories', 'active', '', 'catalog.manage'], ['Brands', 'active', '', 'catalog.manage'], ['Ingredients', 'true', '', 'catalog.manage'],
    ['Products', 'status = ''PUBLISHED''', '', '-'], ['ProductImages', 'exists (select 1 from "Products" p where p.id = "productId")', '', '-'], ['ProductVariants', 'exists (select 1 from "Products" p where p.id = "productId")', '', '-'],
    ['Inventory', 'exists (select 1 from "ProductVariants" v where v.id = "variantId")', '', '-'], ['ProductIngredient', 'true', '', '-'], ['_CategoryToProduct', 'true', '', '-'], ['Models3D', 'true', '', '-'],
    ['Banners', 'active', '', 'content.manage'], ['HomepageSections', 'enabled', '', 'content.manage'], ['BlogPosts', 'status = ''PUBLISHED'' and "publishedAt" <= now()', '', 'content.manage'], ['ShippingZone', 'active', '', 'settings.manage'], ['Districts', 'true', '', '-'],
    ['Reviews', 'status = ''APPROVED'' or "userId" = (select kt_uid())', 'reviews.manage', '-'],
    ['Coupons', '', 'coupons.manage', 'coupons.manage'], ['Settings', '', '', '-'], ['Notifications', '', '', '-'], ['MediaAsset', '', '', '-'],
    ['Orders', '"userId" = (select kt_uid())', 'orders.view', '-'], ['OrderItems', 'exists (select 1 from "Orders" o where o.id = "orderId")', '', '-'], ['OrderEvent', '', 'orders.view', '-'], ['Payments', '', 'orders.view', '-'], ['Refund', '', 'orders.view', '-'],
    ['Users', '', 'customers.view', '-'], ['Subscriber', '', 'customers.view', '-'], ['ContactMessage', '', 'customers.view', '-'], ['Block', '', 'customers.view', '-'], ['InventoryMovement', '', 'inventory.manage', '-'],
    ['PushSub', '', 'marketing.manage', '-'], ['Campaign', '', 'marketing.manage', 'marketing.manage'], ['AdminUsers', '', 'staff.manage', '-'], ['Roles', '', 'staff.manage', '-'], ['Permissions', '', 'staff.manage', '-'], ['_PermissionToRole', '', 'staff.manage', '-'], ['ActivityLogs', '', 'logs.view', '-'], ['EmailLog', '', 'settings.manage', '-']] loop
    if x[2] <> '' then execute format('create policy "kt everyone" on %I for select using (%s)', x[1], x[2]); end if;
    execute format('create policy "kt staff" on %I for select using (%s)', x[1], case when x[3] = '' then '(select kt_staff()) is not null' else format('(select kt_can(%L))', x[3]) end);
    if x[4] <> '-' then execute format('create policy "kt write" on %I for all using ((select kt_can(%L))) with check ((select kt_can(%L)))', x[1], x[4], x[4]); end if;
  end loop;
end $$;
create policy "kt own" on "Addresses" for all using ("userId" = (select kt_uid())) with check ("userId" = (select kt_uid()));
create policy "kt staff" on "Addresses" for select using ((select kt_can('customers.view')));
create policy "kt own" on "Wishlists" for all using ("userId" = (select kt_uid())) with check ("userId" = (select kt_uid()));
create policy "kt staff" on "Wishlists" for select using ((select kt_can('customers.view')));
create policy "kt staff" on "SignIn" for select using ((kind = 'CUSTOMER' and (select kt_can('customers.view'))) or (select kt_can('staff.manage')));
create policy "kt media" on "MediaAsset" for all using ((select kt_can('content.manage') or kt_can('products.manage') or kt_can('catalog.manage'))) with check ((select kt_can('content.manage') or kt_can('products.manage') or kt_can('catalog.manage')));
-- Nobody may set links that run code, whatever form they come from.
do $$ declare x text[]; begin foreach x slice 1 in array array[['Banners', 'href'], ['Campaign', 'href']] loop execute format('alter table %I drop constraint if exists kt_href', x[1]); execute format('alter table %I add constraint kt_href check (%I ~ ''^(/|https://|#|mailto:|tel:)'')', x[1], x[2]); end loop; end $$;

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
revoke select on "Secret", "RateLimit" from anon, authenticated;
revoke select on "Orders" from anon;
grant insert, update, delete on "Categories", "Brands", "Ingredients", "Banners", "HomepageSections", "BlogPosts", "ShippingZone", "Coupons", "Campaign", "MediaAsset", "Addresses", "Wishlists" to authenticated;
grant all on all tables in schema public to service_role;
-- Functions: closed first, then only the ones a browser needs are opened.
do $$ declare f record; open text[] := array['kt_boot', 'kt_search', 'kt_quote', 'kt_order', 'kt_view', 'kt_watch', 'kt_pulse', 'kt_visit', 'kt_track', 'kt_hello', 'kt_failed', 'kt_contact', 'kt_review', 'kt_news', 'kt_push', 'kt_unpush', 'kt_pushkey', 'kt_uid', 'kt_staff', 'kt_can', 'kt_gate']; mine text[] := array['kt_profile', 'kt_unreview', 'kt_admin', 'kt_live', 'kt_clear', 'kt_read', 'kt_act', 'kt_refund', 'kt_delete_orders', 'kt_customer', 'kt_devices', 'kt_seen', 'kt_active', 'kt_signout_staff', 'kt_block', 'kt_unblock', 'kt_save_staff', 'kt_drop_staff', 'kt_save_role', 'kt_drop_role', 'kt_save_product', 'kt_flag_product', 'kt_drop_product', 'kt_stock', 'kt_moderate', 'kt_save_setting', 'kt_order_sections', 'kt_save_model', 'kt_drop_model', 'kt_swap', 'kt_used', 'kt_clear_demo', 'kt_sales', 'kt_totals', 'kt_group', 'kt_low', 'kt_inventory', 'kt_online', 'kt_visitors', 'kt_countries'];
begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname like 'kt\_%' or p.proname = 'make_owner') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig); execute format('grant execute on function %s to service_role', f.sig);
    if f.proname = any (open) then execute format('grant execute on function %s to anon, authenticated', f.sig); elsif f.proname = any (mine) then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
revoke all on function make_owner(text) from service_role;
alter role authenticator set pgrst.db_pre_request = 'public.kt_gate';

-- Reviews without an account are allowed until the shop says otherwise.
insert into "Settings" (key, value) values ('reviews', '{"guest": true}') on conflict (key) do nothing;
update "OrderEvent" set message = 'Order transferred' where message = 'Order shipped';

-- The privacy page says that visits are counted.
update "Settings" set value = jsonb_set(value, '{privacy}', to_jsonb((value ->> 'privacy') || E'\n\n## Visit statistics\nWe count which pages are opened, with the type of device and the country. Your browser gets a random number for this, not your name. If you sign in, visits are linked to your account.')) where key = 'policies' and value ? 'privacy' and value ->> 'privacy' not like '%## Visit statistics%';

-- ───────────── Files ─────────────
-- If this project doesn't allow the SQL editor to do it, everything else still installs and the note at the end says what to click.
do $$ begin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('media', 'media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'video/mp4', 'video/webm', 'model/gltf-binary']) on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "kt media write" on storage.objects;
create policy "kt media write" on storage.objects for all to authenticated using (bucket_id = 'media' and (select public.kt_can('content.manage') or public.kt_can('products.manage') or public.kt_can('catalog.manage'))) with check (bucket_id = 'media' and (select public.kt_can('content.manage') or public.kt_can('products.manage') or public.kt_can('catalog.manage')));
exception when insufficient_privilege then raise warning 'Storage was not set up: create a public bucket named media by hand'; end $$;
notify pgrst, 'reload schema'; notify pgrst, 'reload config';

-- The privacy page says that Google and Facebook are told about visits.
update "Settings" set value = jsonb_set(value, '{privacy}', to_jsonb((value ->> 'privacy') || E'\n\n## Google and Facebook\nWe use Google Analytics and the Facebook Pixel to see how the shop is used and whether our advertisements work. They set cookies and receive the pages you open, the products you look at and the amount of a purchase. They may also receive an email address or phone number in scrambled form, to recognise the same visitor. You can stop this with an ad blocker or in your Google and Facebook settings.')) where key = 'policies' and value ? 'privacy' and value ->> 'privacy' not like '%## Google and Facebook%';

-- An empty shop gets its homepage, menus, texts and 24 sample products.
do $kt$ begin
if not exists (select 1 from "HomepageSections") then
update "Categories" set id = 'cmxylyxp6000u7dr5tzjrc06k' where (slug = 'skincare') and id <> 'cmxylyxp6000u7dr5tzjrc06k' and not exists (select 1 from "Categories" where id = 'cmxylyxp6000u7dr5tzjrc06k');
update "Categories" set id = 'cmxylyxp8000v7dr5a55aob26' where (slug = 'face-wash') and id <> 'cmxylyxp8000v7dr5a55aob26' and not exists (select 1 from "Categories" where id = 'cmxylyxp8000v7dr5a55aob26');
update "Categories" set id = 'cmxylyxpc000w7dr5lzh9s4vb' where (slug = 'toner') and id <> 'cmxylyxpc000w7dr5lzh9s4vb' and not exists (select 1 from "Categories" where id = 'cmxylyxpc000w7dr5lzh9s4vb');
update "Categories" set id = 'cmxylyxpf000x7dr5osrgkvvs' where (slug = 'serum') and id <> 'cmxylyxpf000x7dr5osrgkvvs' and not exists (select 1 from "Categories" where id = 'cmxylyxpf000x7dr5osrgkvvs');
update "Categories" set id = 'cmxylyxph000y7dr51nm00dq1' where (slug = 'moisturizer') and id <> 'cmxylyxph000y7dr51nm00dq1' and not exists (select 1 from "Categories" where id = 'cmxylyxph000y7dr51nm00dq1');
update "Categories" set id = 'cmxylyxpk000z7dr5fmvaplkk' where (slug = 'sunscreen') and id <> 'cmxylyxpk000z7dr5fmvaplkk' and not exists (select 1 from "Categories" where id = 'cmxylyxpk000z7dr5fmvaplkk');
update "Categories" set id = 'cmxylyxpm00107dr5zpk8db65' where (slug = 'face-mask') and id <> 'cmxylyxpm00107dr5zpk8db65' and not exists (select 1 from "Categories" where id = 'cmxylyxpm00107dr5zpk8db65');
update "Categories" set id = 'cmxylyxpo00117dr5i7rkn1dt' where (slug = 'eye-cream') and id <> 'cmxylyxpo00117dr5i7rkn1dt' and not exists (select 1 from "Categories" where id = 'cmxylyxpo00117dr5i7rkn1dt');
update "Categories" set id = 'cmxylyxps00127dr5hzubmgwy' where (slug = 'makeup') and id <> 'cmxylyxps00127dr5hzubmgwy' and not exists (select 1 from "Categories" where id = 'cmxylyxps00127dr5hzubmgwy');
update "Categories" set id = 'cmxylyxpt00137dr55envmr6d' where (slug = 'beauty-tools') and id <> 'cmxylyxpt00137dr55envmr6d' and not exists (select 1 from "Categories" where id = 'cmxylyxpt00137dr55envmr6d');
update "Categories" set id = 'cmxylyxpu00147dr5r5wej01r' where (slug = 'best-sellers') and id <> 'cmxylyxpu00147dr5r5wej01r' and not exists (select 1 from "Categories" where id = 'cmxylyxpu00147dr5r5wej01r');
update "Categories" set id = 'cmxylyxpv00157dr5kbos6skf' where (slug = 'new-arrivals') and id <> 'cmxylyxpv00157dr5kbos6skf' and not exists (select 1 from "Categories" where id = 'cmxylyxpv00157dr5kbos6skf');
update "Categories" set id = 'cmxylyxpx00167dr5ri01bw8n' where (slug = 'glass-skin') and id <> 'cmxylyxpx00167dr5ri01bw8n' and not exists (select 1 from "Categories" where id = 'cmxylyxpx00167dr5ri01bw8n');
update "Categories" set id = 'cmxylyxpy00177dr5eg3w4x3v' where (slug = 'calm-repair') and id <> 'cmxylyxpy00177dr5eg3w4x3v' and not exists (select 1 from "Categories" where id = 'cmxylyxpy00177dr5eg3w4x3v');
update "Brands" set id = 'cmxylyxp0000p7dr59qkx7qm9' where (slug = 'dalbit' or name = 'Dalbit') and id <> 'cmxylyxp0000p7dr59qkx7qm9' and not exists (select 1 from "Brands" where id = 'cmxylyxp0000p7dr59qkx7qm9');
update "Brands" set id = 'cmxylyxp1000q7dr5d7ndr5wh' where (slug = 'haneulso' or name = 'Haneulso') and id <> 'cmxylyxp1000q7dr5d7ndr5wh' and not exists (select 1 from "Brands" where id = 'cmxylyxp1000q7dr5d7ndr5wh');
update "Brands" set id = 'cmxylyxp3000r7dr51lv4iuoi' where (slug = 'onyul' or name = 'Onyul') and id <> 'cmxylyxp3000r7dr51lv4iuoi' and not exists (select 1 from "Brands" where id = 'cmxylyxp3000r7dr51lv4iuoi');
update "Brands" set id = 'cmxylyxp4000s7dr51l4257hn' where (slug = 'sohwadam' or name = 'Sohwadam') and id <> 'cmxylyxp4000s7dr51l4257hn' and not exists (select 1 from "Brands" where id = 'cmxylyxp4000s7dr51l4257hn');
update "Brands" set id = 'cmxylyxp5000t7dr56n5kk4sj' where (slug = 'mirae-atelier' or name = 'Mirae Atelier') and id <> 'cmxylyxp5000t7dr56n5kk4sj' and not exists (select 1 from "Brands" where id = 'cmxylyxp5000t7dr56n5kk4sj');
update "Ingredients" set id = 'cmxylyxpz00187dr5tb815o7l' where (slug = 'snail-mucin' or name = 'Snail Mucin') and id <> 'cmxylyxpz00187dr5tb815o7l' and not exists (select 1 from "Ingredients" where id = 'cmxylyxpz00187dr5tb815o7l');
update "Ingredients" set id = 'cmxylyxq100197dr52gf5ua2z' where (slug = 'centella-asiatica' or name = 'Centella Asiatica') and id <> 'cmxylyxq100197dr52gf5ua2z' and not exists (select 1 from "Ingredients" where id = 'cmxylyxq100197dr52gf5ua2z');
update "Ingredients" set id = 'cmxylyxq2001a7dr5nub9asqs' where (slug = 'hyaluronic-acid' or name = 'Hyaluronic Acid') and id <> 'cmxylyxq2001a7dr5nub9asqs' and not exists (select 1 from "Ingredients" where id = 'cmxylyxq2001a7dr5nub9asqs');
update "Ingredients" set id = 'cmxylyxq3001b7dr5kk37trdz' where (slug = 'niacinamide' or name = 'Niacinamide') and id <> 'cmxylyxq3001b7dr5kk37trdz' and not exists (select 1 from "Ingredients" where id = 'cmxylyxq3001b7dr5kk37trdz');
update "Ingredients" set id = 'cmxylyxq4001c7dr5qcdm1evf' where (slug = 'rice-extract' or name = 'Rice Extract') and id <> 'cmxylyxq4001c7dr5qcdm1evf' and not exists (select 1 from "Ingredients" where id = 'cmxylyxq4001c7dr5qcdm1evf');
update "Ingredients" set id = 'cmxylyxq5001d7dr5ujc6kn95' where (slug = 'ginseng' or name = 'Ginseng') and id <> 'cmxylyxq5001d7dr5ujc6kn95' and not exists (select 1 from "Ingredients" where id = 'cmxylyxq5001d7dr5ujc6kn95');
update "Ingredients" set id = 'cmxylyxq6001e7dr58d3ukjxc' where (slug = 'propolis' or name = 'Propolis') and id <> 'cmxylyxq6001e7dr58d3ukjxc' and not exists (select 1 from "Ingredients" where id = 'cmxylyxq6001e7dr58d3ukjxc');
INSERT INTO "Banners" (id, title, subtitle, cta, href, image, placement, sort, active, "startsAt", "endsAt") VALUES
	('cmxylyxx400887dr5z9rm61yo', 'Gold, slowly', 'Ginseng and propolis for skin that wants more.', 'Shop the pair', '/shop?q=propolis', '/scenes/noir.webp', 'HOME', 0, true, NULL, NULL),
	('cmxylyxx400897dr5cgmdh6o6', 'Glass skin, layer by layer', 'Six light steps for a bare-faced glow.', 'See the ritual', '/category/glass-skin', '/scenes/morning.webp', 'SLIDER', 0, true, NULL, NULL),
	('cmxylyxx4008a7dr5v5rh1rc6', 'Colour that stays soft', 'Velvet lips and cushions for warm weather.', 'Shop makeup', '/category/makeup', '/scenes/colour.webp', 'SLIDER', 1, true, NULL, NULL),
	('cmxylyxx4008b7dr5ctaaa8e2', 'Rich, never heavy', 'Creams chosen for our climate first.', 'Shop moisturisers', '/category/moisturizer', '/scenes/cream.webp', 'SLIDER', 2, true, NULL, NULL),
	('cmxylyxx4008c7dr5vy4ddkg0', 'Glass Skin Ritual', 'Six layers of light hydration', 'Explore', '/category/glass-skin', '/scenes/ritual.webp', 'SHOP', 0, true, NULL, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO "BlogPosts" (id, title, slug, excerpt, body, cover, author, status, "publishedAt", "seoTitle", "seoDescription", "createdAt", "updatedAt") VALUES
	('cmxylyxx6008d7dr5vbj78cc4', 'How to layer in humid weather', 'layering-in-humid-weather', 'Ten steps were never the point. Three thin ones will carry you through a Dhaka summer.', 'The famous ten-step routine was always a menu, not a rule. In thirty-four degrees and ninety percent humidity, most of us need three things: a clean face, a layer of water, and sunscreen.
## Morning
- Rinse with cool water, or a low-pH wash if you wake up oily
- Press in one layer of a watery toner
- Finish with a light sunscreen and give it five minutes
## Evening
This is where the richer textures belong. Cleanse twice if you wore sunscreen, then let your serum and cream do their work while a fan does the rest.
If your skin feels sticky after five minutes, you''ve used too much. Halve it tomorrow.', '/scenes/morning.webp', 'Korean Tone', 'PUBLISHED', '2026-12-17 11:16:19.386', NULL, NULL, '2026-12-22 11:16:19.387', '2026-12-22 11:16:19.387'),
	('cmxylyxx8008e7dr5m2ary2ed', 'Rice water, from kitchen to dressing table', 'rice-water', 'The cloudy water most of us pour away has been kept for the face for generations.', 'Ask in a Korean household and someone''s grandmother washed her face with the second rinse of the rice. The first rinse carries dust. The second is milky with starch and leaves skin feeling soft.
## Why we prefer a toner
Home-made rice water spoils within days, and quickly in our climate. A formulated toner is filtered, stable and safe to keep on a shelf.
## How to use it
Pour a small pool into your palm. Press rather than wipe. When it has gone, do it once more.', '/scenes/ingredient-rice-extract.webp', 'Korean Tone', 'PUBLISHED', '2026-12-04 11:16:19.388', NULL, NULL, '2026-12-22 11:16:19.388', '2026-12-22 11:16:19.388'),
	('cmxylyxx9008f7dr52yrmffb5', 'Two minutes with a gua sha', 'two-minutes-gua-sha', 'Light pressure, slow strokes, and a few drops of something slippery.', 'A gua sha won''t change your bone structure. What it does well is loosen a tight jaw and take down the look of morning puffiness.
## The two-minute version
- Start with serum or oil so the stone glides
- Five strokes from chin to ear, on each side
- Five from beside the nose to the temple
- Five from brow to hairline
Hold the stone almost flat, and use less pressure than you think. Wash it with mild soap and dry it well.', '/products/jade-gua-sha-2.webp', 'Korean Tone', 'PUBLISHED', '2026-11-21 11:16:19.389', NULL, NULL, '2026-12-22 11:16:19.39', '2026-12-22 11:16:19.39')
ON CONFLICT DO NOTHING;
INSERT INTO "Brands" (id, name, slug, description, origin, logo, active) VALUES
	('cmxylyxp0000p7dr59qkx7qm9', 'Dalbit', 'dalbit', 'Dalbit means moonlight. Slow, overnight care built around rose, rice and quiet textures.', 'Seoul, Korea', NULL, true),
	('cmxylyxp1000q7dr5d7ndr5wh', 'Haneulso', 'haneulso', 'Weightless hydration in the colours of an early sky.', 'Seoul, Korea', NULL, true),
	('cmxylyxp3000r7dr51lv4iuoi', 'Onyul', 'onyul', 'Warmth and balance. Barrier-minded formulas with propolis, honey and centella.', 'Seoul, Korea', NULL, true),
	('cmxylyxp4000s7dr51l4257hn', 'Sohwadam', 'sohwadam', 'Heritage ingredients such as ginseng and camellia, in modern textures.', 'Seoul, Korea', NULL, true),
	('cmxylyxp5000t7dr56n5kk4sj', 'Mirae Atelier', 'mirae-atelier', 'Soft colour and precise tools for a finish that still looks like skin.', 'Seoul, Korea', NULL, true)
ON CONFLICT DO NOTHING;
INSERT INTO "Categories" (id, kind, name, slug, description, image, sort, active, featured, "parentId", faq, guide, "seoDescription", "seoTitle") VALUES
	('cmxylyxp6000u7dr5tzjrc06k', 'CATEGORY', 'Skincare', 'skincare', 'Every step, from first cleanse to last layer.', NULL, 0, true, false, NULL, '[{"a": "Three is enough to begin: wash, moisturize and protect with sunscreen. Add a toner or serum when you want to work on something specific.", "q": "How many steps do I need?"}, {"a": "Go from the thinnest texture to the thickest. Sunscreen is always the last step in the morning.", "q": "What order should I apply products in?"}, {"a": "Wait at least a week, better two. If your skin reacts, you will know which product caused it.", "q": "How soon should I add a second new product?"}]', '## Building a Korean skincare routine in Bangladesh
Korean skincare is about layers, not quantity. Start with three things you will use every day: a gentle face wash, a light moisturizer and a sunscreen. Add one treatment at a time, and give it a few weeks before you judge it.
## Order of use
- Morning: face wash, toner, serum, moisturizer, sunscreen
- Night: cleanse twice if you wear sunscreen or makeup, then toner, serum and cream
## Heat, humidity and dust
In hot, humid months, choose gels and watery serums over heavy creams. In the dry winter weeks, add a richer cream on top of the same routine rather than changing everything.', NULL, NULL),
	('cmxylyxp8000v7dr5a55aob26', 'CATEGORY', 'Face Wash', 'face-wash', 'Low-foam cleansers that leave skin soft, never tight.', NULL, 1, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Twice a day suits most people. After heavy sweating, rinse with water or use a very mild cleanser.", "q": "How often should I wash my face?"}, {"a": "No. One gentle wash is enough.", "q": "Do I need to double cleanse in the morning?"}]', '## Choosing a Korean face wash
A good face wash leaves skin clean and comfortable. If your face feels tight afterwards, the cleanser is too strong for daily use. Look for a low-pH formula if your skin is easily irritated.
## By skin type
- Oily or combination: a gel that rinses clean
- Dry or sensitive: a milk or cream with very little foam
- Normal: whichever texture you enjoy
## Double cleansing
Sunscreen and makeup don''t always come off with one wash. In the evening, melt them with a cleansing milk or oil first, then use your regular face wash.', NULL, NULL),
	('cmxylyxpc000w7dr5lzh9s4vb', 'CATEGORY', 'Toner', 'toner', 'The first layer of water.', NULL, 2, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "No. Your hands waste less and are gentler on skin.", "q": "Do I need a cotton pad?"}, {"a": "It''s helpful, not essential. If you only want three steps, choose face wash, moisturizer and sunscreen.", "q": "Is toner necessary?"}]', '## What a Korean toner does
Most Korean toners add water; they aren''t the sharp, alcohol-heavy liquids many of us remember. They soften skin after washing, so the layers that follow spread more easily.
## How to use it
Pour a little into your palms and press it in while your skin is still damp. In dry weather, repeat with two or three thin layers.
## Ingredients to look for
- Rice extract for a softer, brighter look
- Centella for skin that feels hot or unsettled
- Hyaluronic acid for light hydration', NULL, NULL),
	('cmxylyxpf000x7dr5osrgkvvs', 'CATEGORY', 'Serum', 'serum', 'Concentrated care, one dropper at a time.', '/products/rose-petal-serum-1.webp', 3, true, true, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Yes. Apply the more watery one first. Introduce them on different weeks so you can see how your skin responds.", "q": "Can I use two serums together?"}, {"a": "Around six to ten weeks with daily use, depending on how many drops you use.", "q": "How long does a 30 ml serum last?"}, {"a": "Choose a light, watery texture. Niacinamide is a common choice for skin that gets shiny.", "q": "Which serum suits oily skin?"}]', '## Finding the right Korean serum
A serum is the step you choose for a reason. Decide on one concern, then pick the ingredient known for it.
## Match the ingredient to your skin
- Dullness or uneven tone: niacinamide or rice extract
- Dehydration: hyaluronic acid or snail mucin
- Redness and discomfort: centella or propolis
- Tired-looking skin: ginseng
## How to apply
Use three or four drops on damp skin after toner, press it in, and follow with moisturizer. More drops won''t work faster.', NULL, NULL),
	('cmxylyxph000y7dr51nm00dq1', 'CATEGORY', 'Moisturizer', 'moisturizer', 'Creams that cushion and seal.', '/products/ginseng-renewal-cream-1.webp', 4, true, true, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "A light gel is unlikely to. Skin that is stripped and left bare often feels greasier by afternoon.", "q": "Will moisturizer make oily skin worse?"}, {"a": "Yes. Many people prefer something lighter under sunscreen and richer at night.", "q": "Can I use the same cream day and night?"}]', '## Choosing a moisturizer for our weather
Every skin type needs moisturizer, oily skin included. What changes is the texture.
## Texture guide
- Water gel: humid days and oily skin
- Light cream: most people, most of the year
- Rich cream: dry skin, air-conditioned rooms and winter nights
## Make it work harder
Apply it within a minute or two of your serum, while skin is still slightly damp. The cream holds that water in.', NULL, NULL),
	('cmxylyxpk000z7dr5fmvaplkk', 'CATEGORY', 'Sunscreen', 'sunscreen', 'Light daily protection with no white cast.', NULL, 5, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Yes. A large share of UV light passes through cloud.", "q": "Do I need sunscreen on cloudy days?"}, {"a": "Yes. Let it settle for a few minutes first.", "q": "Can I wear sunscreen under makeup?"}, {"a": "Each product page describes the finish. Tone-up sunscreens brighten slightly on purpose.", "q": "Will it leave a white cast?"}]', '## Korean sunscreen in Bangladesh
If you use one product every day, make it sunscreen. Korean formulas are popular because they feel light and are easy to wear in heat.
## How much to use
Two finger-lengths cover the face and neck. Put it on as the last step of your morning routine and renew it every two hours when you''re outdoors.
## Reading the label
SPF describes protection from UVB, the rays that burn. The PA rating, from + to ++++, describes protection from UVA. For days outside, look for SPF 50+ with PA+++ or higher.', NULL, NULL),
	('cmxylyxpm00107dr5zpk8db65', 'CATEGORY', 'Face Mask', 'face-mask', 'Twenty minutes that belong to you.', NULL, 6, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "No, press the rest of the essence in and moisturize.", "q": "Do I rinse after a sheet mask?"}, {"a": "There''s no need to. If your skin feels irritated, take a break.", "q": "Can I use a mask every day?"}]', '## Sheet masks and sleeping masks
A sheet mask gives skin a long drink in about twenty minutes. A sleeping mask is the last layer at night and is washed off in the morning.
## When to use them
Once or twice a week is plenty for most people. The evening before an event is a good moment for a sheet mask.
## Getting the best from a sheet mask
Take it off while it''s still damp, press in what remains, and close with moisturizer. Leaving it on until it dries can draw water back out.', NULL, NULL),
	('cmxylyxpo00117dr5i7rkn1dt', 'CATEGORY', 'Eye Cream', 'eye-cream', 'Tender textures for the thinnest skin.', NULL, 7, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Whenever the area feels dry. There''s no right age.", "q": "At what age should I start?"}, {"a": "Before, so it reaches the skin directly.", "q": "Eye cream before or after moisturizer?"}]', '## Caring for the eye area
The skin around the eyes is thin and shows dryness first. An eye cream keeps it comfortable and helps concealer sit better.
## How to apply
Take an amount the size of a grain of rice for both eyes. Tap it along the bone with your ring finger, and keep it away from the lash line.
## What to expect
Hydration softens fine, dry lines quickly. Dark circles caused by bone structure or sleep won''t disappear with a cream, whatever the label says.', NULL, NULL),
	('cmxylyxps00127dr5hzubmgwy', 'CATEGORY', 'Makeup', 'makeup', 'Sheer colour and a soft-focus finish.', '/products/velvet-tone-lipstick-1.webp', 8, true, true, NULL, '[{"a": "Use less of it. Blot before you powder, and set only the centre of your face.", "q": "How do I make base makeup last in humidity?"}, {"a": "About once a week with mild soap, and let it dry fully.", "q": "How often should I wash a cushion puff?"}]', '## The Korean makeup look
Korean makeup starts with skin that looks like skin. Coverage is thin, colour is soft, and everything blends at the edges.
## Where to start
- Base: a cushion, tapped on in thin layers only where you need it
- Lips: colour concentrated in the centre and blurred outward
- Cheeks: a sheer tint close to your natural flush
## Choosing a cushion shade
Compare the shade with your jawline in daylight. If you''re between two, the one closer to your neck looks more natural.', NULL, NULL),
	('cmxylyxpt00137dr55envmr6d', 'CATEGORY', 'Beauty Tools', 'beauty-tools', 'Cool stone and slow hands.', '/products/jade-gua-sha-1.webp', 9, true, true, NULL, '[{"a": "No. It can reduce puffiness for a few hours, but it doesn''t change bone or fat.", "q": "Will gua sha change my face shape?"}, {"a": "Wait until your skin has settled.", "q": "Can I use it on irritated skin?"}]', '## Gua sha and face rollers
These tools are for slow, light massage. They feel cooling, ease tension in the jaw, and can reduce morning puffiness for a while.
## How to use them
Apply a serum or oil first so the stone glides. Work from the centre of the face outward, with the tool almost flat and very little pressure.
## Care
Wash the tool with mild soap after every use and dry it. Store it somewhere it can''t fall.', NULL, NULL),
	('cmxylyxpu00147dr5r5wej01r', 'COLLECTION', 'Best Sellers', 'best-sellers', 'The pieces our customers return to.', NULL, 10, true, false, NULL, '[]', '', NULL, NULL),
	('cmxylyxpv00157dr5kbos6skf', 'COLLECTION', 'New Arrivals', 'new-arrivals', 'Just landed from Seoul.', NULL, 11, true, false, NULL, '[]', '', NULL, NULL),
	('cmxylyxpx00167dr5ri01bw8n', 'COLLECTION', 'Glass Skin Ritual', 'glass-skin', 'Layered hydration for a clear, reflective finish.', NULL, 12, true, false, NULL, '[]', '', NULL, NULL),
	('cmxylyxpy00177dr5eg3w4x3v', 'COLLECTION', 'Calm & Repair', 'calm-repair', 'Gentle formulas for reactive days.', NULL, 13, true, false, NULL, '[]', '', NULL, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO "Coupons" (id, code, description, type, value, "minSubtotal", "maxDiscount", "usageLimit", "perCustomer", "usedCount", "startsAt", "endsAt", active) VALUES
	('cmxylyxx200857dr5p0dwa80x', 'WELCOME10', '10% off your first order', 'PERCENT', 10, 0, 500, NULL, 1, 0, NULL, NULL, true),
	('cmxylyxx200867dr54hvmj84r', 'GLOW300', '৳300 off orders over ৳3,500', 'FIXED', 300, 3500, NULL, NULL, NULL, 0, NULL, NULL, true),
	('cmxylyxx200877dr5eu28tcdk', 'FREEDEL', 'Free delivery', 'FREE_SHIPPING', 0, 1500, NULL, NULL, NULL, 0, NULL, NULL, true)
ON CONFLICT DO NOTHING;
INSERT INTO "HomepageSections" (id, type, label, sort, enabled, content, "updatedAt") VALUES
	('cmxylyxxb008g7dr5z5h4ezqt', 'HERO', 'Hero', 0, true, '{"body": "Discover the science of Korean skincare. Experience your most radiant skin.", "image": "/scenes/hero-bottle.webp", "title": "THE ART OF\nKOREAN BEAUTY", "video": null, "ctaHref": "/collections", "chapters": ["Rose water, where water used to be.", "Thin layers. Real patience.", "Light, held in glass."], "cta2Href": "/shop", "ctaLabel": "EXPLORE COLLECTION", "products": ["cmxylyxq8001f7dr55b1wgq21"], "cta2Label": "SHOP NOW"}', '2026-12-22 11:16:19.391'),
	('cmxylyxxc008h7dr5mzp3s7yk', 'STORY', 'Skincare, reimagined', 1, true, '{"body": "Korean skincare works in light layers. Each one has a single job, and gives the next a better place to begin.", "image": "/scenes/reimagined.webp", "title": "SKINCARE,\nREIMAGINED", "ctaHref": "/category/serum", "ctaLabel": "Shop serums"}', '2026-12-22 11:16:19.392'),
	('cmxylyxxd008i7dr5299czj46', 'SLIDES', 'Picture slider', 2, true, '{"effect": "coverflow", "seconds": 6}', '2026-12-22 11:16:19.394'),
	('cmxylyxxe008j7dr5hc5bqpj2', 'VIDEO', 'Video', 3, true, '{"body": "Light, glass and a few good textures.", "size": "full", "image": "/scenes/film.webp", "sound": false, "title": "Slow beauty,\nin motion.", "video": "/scenes/film.mp4", "ctaHref": "/shop", "ctaLabel": "Shop the collection"}', '2026-12-22 11:16:19.395'),
	('cmxylyxxf008k7dr5niktx3cr', 'INGREDIENTS', 'Ingredients', 4, true, '{"body": "Seven ingredients appear again and again in our formulas. This is what each one is there to do.", "title": "PURE INGREDIENTS.\nPOWERFUL RESULTS."}', '2026-12-22 11:16:19.396'),
	('cmxylyxxg008l7dr546fi9kzk', 'VIEWER', '3D viewer', 5, true, '{"body": "Drag to spin, zoom in close, and tap the markers to see what is inside.", "title": "Turn it in the light.", "products": ["cmxylyxr3001y7dr5s70k3rsi", "cmxylyxq8001f7dr55b1wgq21", "cmxylyxt3003q7dr5n3ylxmnt", "cmxylyxvk006d7dr56apubb9n", "cmxylyxwo007t7dr5ncpq3o7d"]}', '2026-12-22 11:16:19.397'),
	('cmxylyxxh008m7dr5mdo814sg', 'GLOW', 'Your glow', 6, true, '{"body": "A dry surface scatters light. A hydrated one reflects it. Drag across to see the difference in texture.", "note": "Illustration of surface texture, rendered in 3D. It is not a customer photograph or a clinical result.", "after": "/scenes/skin-after.webp", "title": "YOUR SKIN.\nYOUR GLOW.", "before": "/scenes/skin-before.webp", "afterLabel": "Hydrated surface", "beforeLabel": "Dry surface"}', '2026-12-22 11:16:19.398'),
	('cmxylyxxi008n7dr52rbjl3i7', 'GALLERY', 'The K-beauty collection', 7, true, '{"body": "The pieces our customers come back for.", "title": "THE K-BEAUTY\nCOLLECTION", "ctaHref": "/category/best-sellers", "ctaLabel": "Shop best sellers", "products": []}', '2026-12-22 11:16:19.399'),
	('cmxylyxxk008o7dr5kke04rt8', 'DETAIL', 'Beauty in every detail', 8, true, '{"body": "Weighted caps. Glass you want to keep. Textures worth slowing down for.", "image": "/scenes/ritual.webp", "title": "BEAUTY IN\nEVERY DETAIL", "image2": "/scenes/macro.webp", "image3": "/scenes/cream.webp"}', '2026-12-22 11:16:19.4'),
	('cmxylyxxl008p7dr59bbuwgw2', 'CAROUSEL', 'Product carousel', 9, true, '{"title": "Meet the regulars", "products": ["cmxylyxtw004j7dr5p3p513mf", "cmxylyxtc003y7dr5npih0h9g", "cmxylyxvu006s7dr55x22mx1k", "cmxylyxrg00287dr5y0smxmwf", "cmxylyxwe007k7dr5mx8q4vgr"]}', '2026-12-22 11:16:19.401'),
	('cmxylyxxm008q7dr5ucqo0nzd', 'BANNERS', 'Promotional banners', 10, true, '{}', '2026-12-22 11:16:19.402'),
	('cmxylyxxn008r7dr5iocmzbvr', 'COLLECTIONS', 'Featured collections', 11, true, '{"body": "", "title": "Find your ritual"}', '2026-12-22 11:16:19.404'),
	('cmxylyxxo008s7dr5mk6xz69y', 'JOURNAL', 'Journal', 12, true, '{"title": "From the journal"}', '2026-12-22 11:16:19.405'),
	('cmxylyxxq008t7dr5jfz0kfk3', 'NEWSLETTER', 'Newsletter', 13, true, '{"body": "New arrivals, slow rituals and the occasional private offer.", "title": "Letters from Seoul"}', '2026-12-22 11:16:19.406')
ON CONFLICT DO NOTHING;
INSERT INTO "Ingredients" (id, name, korean, slug, description, image) VALUES
	('cmxylyxpz00187dr5tb815o7l', 'Snail Mucin', '달팽이 점액', 'snail-mucin', 'A silky humectant that holds water at the surface, so skin feels supple and looks smooth.', '/scenes/ingredient-snail-mucin.webp'),
	('cmxylyxq100197dr52gf5ua2z', 'Centella Asiatica', '병풀', 'centella-asiatica', 'A small round leaf with a long history in Korean care. Chosen for skin that feels hot, tight or unsettled.', '/scenes/ingredient-centella-asiatica.webp'),
	('cmxylyxq2001a7dr5nub9asqs', 'Hyaluronic Acid', '히알루론산', 'hyaluronic-acid', 'Several molecular weights bind moisture in thin, weightless layers.', '/scenes/ingredient-hyaluronic-acid.webp'),
	('cmxylyxq3001b7dr5kk37trdz', 'Niacinamide', '나이아신아마이드', 'niacinamide', 'Vitamin B3 for a more even-looking tone and a refined surface.', '/scenes/ingredient-niacinamide.webp'),
	('cmxylyxq4001c7dr5qcdm1evf', 'Rice Extract', '쌀 추출물', 'rice-extract', 'The water left from washing rice, a household beauty secret, refined into a softening essence.', '/scenes/ingredient-rice-extract.webp'),
	('cmxylyxq5001d7dr5ujc6kn95', 'Ginseng', '인삼', 'ginseng', 'Slow-grown root, rich in saponins, used to revive skin that looks tired.', '/scenes/ingredient-ginseng.webp'),
	('cmxylyxq6001e7dr58d3ukjxc', 'Propolis', '프로폴리스', 'propolis', 'Resin gathered by bees. It leaves a comforting, honeyed glow.', '/scenes/ingredient-propolis.webp')
ON CONFLICT DO NOTHING;
INSERT INTO "Products" (id, slug, name, "brandId", tagline, description, benefits, "skinTypes", "howToUse", price, "salePrice", "effectivePrice", status, featured, "modelShape", "modelTint", "modelCap", "modelUrl", "videoUrl", "seoTitle", "seoDescription", "ratingAvg", "ratingCount", "soldCount", "isDemo", "createdAt", "updatedAt", "model3dId") VALUES
	('cmxylyxq8001f7dr55b1wgq21', 'rose-petal-serum', 'Rose Petal Radiance Serum', 'cmxylyxp0000p7dr59qkx7qm9', 'A drop of rose light', 'Rose water replaces plain water in this silken serum. Niacinamide and hyaluronic acid sink in quickly and leave a soft, lit-from-within finish that sits well under makeup.', '{"Leaves skin looking even and luminous","Hydrates without weight","Layers well under makeup"}', '{Dry,Combination,Normal}', 'After toner, press three or four drops into damp skin. Follow with moisturizer. Use morning and night.', 3450, 2950, 2950, 'PUBLISHED', true, 'dropper', '#dc927c', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 412, true, '2026-08-24 11:16:19.135', '2026-12-22 11:16:19.153', NULL),
	('cmxylyxqr001p7dr5vaas8gk0', 'snail-dew-essence', 'Snail Dew Essence', 'cmxylyxp1000q7dr5d7ndr5wh', 'The bounce you can see', 'A high concentration of snail mucin in a stretchy, clear essence. It cushions skin that has lost its spring and gives a glassy surface in one layer.', '{"Plumps the look of dry lines","Smooths uneven texture","Glassy, never sticky"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'After toner, press three or four drops into damp skin. Follow with moisturizer. Use morning and night.', 2650, NULL, 2650, 'PUBLISHED', true, 'dropper', '#efd9c4', '#d8b78f', NULL, NULL, NULL, NULL, 4.7, 3, 538, true, '2026-06-05 11:16:19.154', '2026-12-22 11:16:19.165', NULL),
	('cmxylyxr3001y7dr5s70k3rsi', 'propolis-honey-ampoule', 'Propolis Honey Ampoule', 'cmxylyxp3000r7dr51lv4iuoi', 'Honeyed comfort', 'Golden, warm and slow-moving. Propolis and panthenol wrap stressed skin in a thin protective film with a healthy sheen.', '{"Comforts skin that feels tight","Adds a honeyed glow","Supports the moisture barrier"}', '{Dry,Sensitive,Normal}', 'After toner, press three or four drops into damp skin. Follow with moisturizer. Use morning and night.', 2890, NULL, 2890, 'PUBLISHED', true, 'dropper', '#d38a35', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 187, true, '2026-12-10 11:16:19.167', '2026-12-22 11:16:19.179', NULL),
	('cmxylyxrg00287dr5y0smxmwf', 'rice-water-toner', 'Rice Water Bright Toner', 'cmxylyxp0000p7dr59qkx7qm9', 'First water', 'A milky toner inspired by the rinse water of Korean kitchens. It softens the surface, evens the look of dull areas and prepares skin for what follows.', '{"Softens in the first layer","Brightens the look of dull skin","Milky, comfortable texture"}', '{Dry,Normal,Combination}', 'After cleansing, pat a small pool into skin with your palms. Repeat up to three layers on dry days.', 2150, 1890, 1890, 'PUBLISHED', true, 'toner', '#f3e9dc', '#d8b78f', NULL, NULL, NULL, NULL, 5, 2, 366, true, '2026-07-25 11:16:19.18', '2026-12-22 11:16:19.188', NULL),
	('cmxylyxrq002g7dr5xzvkoobs', 'centella-calm-toner', 'Centella Calm Toner', 'cmxylyxp3000r7dr51lv4iuoi', 'Quiet for loud days', 'A watery, fragrance-free toner built on centella leaf water. It takes the heat out of skin after sun, shaving or a long commute.', '{"Cools skin that feels hot","Fragrance free","Light enough for humid weather"}', '{Sensitive,Oily,Combination}', 'Pat into clean skin, or soak cotton pads and rest them on cheeks for five minutes.', 1950, NULL, 1950, 'PUBLISHED', false, 'toner', '#c5d3ae', '#f4ebe2', NULL, NULL, NULL, NULL, 4.3, 3, 221, true, '2026-09-23 11:16:19.19', '2026-12-22 11:16:19.198', NULL),
	('cmxylyxrz002p7dr581skqf62', 'cloud-hydra-toner', 'Cloud Hydra Toner', 'cmxylyxp1000q7dr5d7ndr5wh', 'Water, in layers', 'Five weights of hyaluronic acid in a toner that feels like water and wears like a light serum.', '{"Hydrates in thin layers","No residue in humidity","Pairs with any serum"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Press into damp skin. Layer two or three times for extra dewiness.', 2050, NULL, 2050, 'PUBLISHED', false, 'toner', '#cfdfe6', '#c9ced1', NULL, NULL, NULL, NULL, 4.5, 4, 98, true, '2026-12-13 11:16:19.198', '2026-12-22 11:16:19.211', NULL),
	('cmxylyxsc002z7dr51wq5qx7c', 'petal-foam-cleanser', 'Petal Foam Cleanser', 'cmxylyxp0000p7dr59qkx7qm9', 'Soft lather, soft skin', 'A low-pH cream that whips into fine foam. It lifts sunscreen and city dust and rinses clean without that squeaky feeling.', '{"Low pH","Rinses without tightness","Fine, dense foam"}', '{Normal,Combination,Dry}', 'Lather a pea-sized amount with water. Massage for one minute and rinse with lukewarm water.', 1450, NULL, 1450, 'PUBLISHED', false, 'tube', '#f1cfc8', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 344, true, '2026-05-26 11:16:19.212', '2026-12-22 11:16:19.22', NULL),
	('cmxylyxsm00377dr58d3fvem8', 'green-leaf-gel-wash', 'Green Leaf Gel Wash', 'cmxylyxp3000r7dr51lv4iuoi', 'Clear without stripping', 'A cushiony gel for skin that shines by noon. Centella and mild surfactants clear excess oil and leave the barrier alone.', '{"Clears excess oil","Gentle enough for twice a day","Pump bottle for easy mornings"}', '{Oily,Combination,Sensitive}', 'Massage one pump over damp skin and rinse.', 1690, NULL, 1690, 'PUBLISHED', false, 'pump', '#d5dfc4', '#f4ebe2', NULL, NULL, NULL, NULL, 4.7, 3, 156, true, '2026-10-08 11:16:19.221', '2026-12-22 11:16:19.229', NULL),
	('cmxylyxsu003g7dr549iw3vn7', 'camellia-cleansing-milk', 'Camellia Cleansing Milk', 'cmxylyxp4000s7dr51l4257hn', 'Melt the day away', 'A light milk with camellia seed oil that dissolves makeup and leaves skin nourished. The perfect first cleanse.', '{"Dissolves makeup and sunscreen","Nourishing slip","No oily film"}', '{Dry,Sensitive,Normal}', 'Massage two pumps onto dry skin, add water to emulsify, then rinse.', 1990, NULL, 1990, 'PUBLISHED', false, 'pump', '#f5ede3', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 88, true, '2026-10-23 11:16:19.229', '2026-12-22 11:16:19.237', NULL),
	('cmxylyxt3003q7dr5n3ylxmnt', 'ginseng-renewal-cream', 'Ginseng Renewal Cream', 'cmxylyxp4000s7dr51l4257hn', 'Heritage, whipped', 'Six-year ginseng in a dense cream that melts on contact. A rich last layer for skin that looks tired by evening.', '{"Rich but melts in","Skin looks rested by morning","Softens the look of fine lines"}', '{Dry,Normal}', 'Warm a small amount between your fingertips and press over face and neck as the last step at night, or before sunscreen in the morning.', 4850, 4290, 4290, 'PUBLISHED', true, 'jar', '#ecc9a2', '#c99a83', NULL, NULL, NULL, NULL, 4, 2, 243, true, '2026-06-25 11:16:19.238', '2026-12-22 11:16:19.247', NULL),
	('cmxylyxtc003y7dr5npih0h9g', 'barrier-cloud-cream', 'Barrier Cloud Cream', 'cmxylyxp1000q7dr5d7ndr5wh', 'Cushion for your barrier', 'Whipped ceramide cream with the bounce of a cloud. It seals in water and calms the look of redness.', '{"Seals in moisture","Whipped, breathable texture","Good for reactive skin"}', '{Sensitive,Dry,Combination}', 'Warm a small amount between your fingertips and press over face and neck as the last step at night, or before sunscreen in the morning.', 2950, NULL, 2950, 'PUBLISHED', true, 'jar', '#f4dcd7', '#e9dcd4', NULL, NULL, NULL, NULL, 4.7, 3, 291, true, '2026-09-13 11:16:19.247', '2026-12-22 11:16:19.255', NULL),
	('cmxylyxtl00497dr5ua4cnvjl', 'dew-water-gel', 'Dew Water Gel', 'cmxylyxp1000q7dr5d7ndr5wh', 'Made for the monsoon', 'A gel cream that breaks into water on the skin. All the hydration, none of the shine, even in July in Dhaka.', '{"Bursts into water","Matte within minutes","Made for humid weather"}', '{Oily,Combination,Normal}', 'Warm a small amount between your fingertips and press over face and neck as the last step at night, or before sunscreen in the morning.', 2450, NULL, 2450, 'PUBLISHED', false, 'jar', '#c9dde4', '#cdd3d6', NULL, NULL, NULL, NULL, 4.3, 4, 132, true, '2026-12-07 11:16:19.256', '2026-12-22 11:16:19.267', NULL),
	('cmxylyxtw004j7dr5p3p513mf', 'silk-veil-sunscreen', 'Silk Veil Sunscreen SPF 50+', 'cmxylyxp1000q7dr5d7ndr5wh', 'Protection you can''t see', 'A lightweight daily sunscreen that spreads like lotion and dries to a silky, invisible veil. PA++++.', '{"SPF 50+ PA++++","No white cast","Sits well under makeup"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Apply two finger-lengths as the last step of your morning routine. Reapply every two hours in the sun.', 1890, NULL, 1890, 'PUBLISHED', true, 'tube', '#f8f1e8', '#d8b78f', NULL, NULL, NULL, NULL, 4.5, 2, 612, true, '2026-07-15 11:16:19.268', '2026-12-22 11:16:19.275', NULL),
	('cmxylyxu5004r7dr5vjlyzi41', 'tone-up-sun-cream', 'Rosy Tone-Up Sun Cream', 'cmxylyxp0000p7dr59qkx7qm9', 'A little lift', 'Sunscreen with the softest rose tint. It evens the look of skin on days you''d rather skip foundation.', '{"SPF 50+ PA+++","Subtle rosy correction","Soft-focus finish"}', '{Normal,Combination,Dry}', 'Smooth evenly over face and neck. Reapply through the day.', 1990, NULL, 1990, 'PUBLISHED', false, 'tube', '#efbfb8', '#f4ebe2', NULL, NULL, NULL, NULL, 4, 3, 76, true, '2026-12-02 11:16:19.276', '2026-12-22 11:16:19.283', NULL),
	('cmxylyxud00507dr561oj57bv', 'rice-glow-sheet-mask', 'Rice Glow Sheet Mask', 'cmxylyxp0000p7dr59qkx7qm9', 'Twenty minutes, one glow', 'A bamboo-fibre sheet soaked in rice essence. Ideal the night before something important.', '{"Instant dewy finish","Fine sheet that hugs the face","A full bottle''s care in one mask"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Smooth over toned skin for 15–20 minutes. Pat in what remains.', 250, NULL, 250, 'PUBLISHED', false, 'sachet', '#f0dfc9', '#d8b78f', NULL, NULL, NULL, NULL, 4.8, 4, 903, true, '2026-08-04 11:16:19.284', '2026-12-22 11:16:19.293', NULL),
	('cmxylyxun005c7dr5hn0wtf3c', 'midnight-rose-mask', 'Midnight Rose Mask', 'cmxylyxp0000p7dr59qkx7qm9', 'For late nights', 'A deeper, richer sheet mask with rose and ceramides for skin that hasn''t slept enough.', '{"Deep overnight comfort","Softens the look of fatigue","Delicate rose scent"}', '{Dry,Normal}', 'Smooth over toned skin for 20 minutes before bed.', 290, NULL, 290, 'PUBLISHED', false, 'sachet', '#c9737a', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 254, true, '2026-10-03 11:16:19.294', '2026-12-22 11:16:19.302', NULL),
	('cmxylyxuv005m7dr5v9jpzloo', 'honey-sleeping-mask', 'Honey Sleeping Mask', 'cmxylyxp3000r7dr51lv4iuoi', 'Wake up softer', 'A bouncy overnight mask with propolis. Smooth it on, go to sleep, and wash off a softer face.', '{"Overnight softness","Doesn''t stain pillows","Comforting honey texture"}', '{Dry,Combination,Normal}', 'Spread a thin layer as the last step twice a week. Rinse in the morning.', 2350, NULL, 2350, 'PUBLISHED', false, 'jar', '#e3a64f', '#f4ebe2', NULL, NULL, NULL, NULL, 4, 3, 172, true, '2026-08-14 11:16:19.302', '2026-12-22 11:16:19.309', NULL),
	('cmxylyxv3005v7dr51xnanfcl', 'ginseng-eye-cream', 'Ginseng Eye Cream', 'cmxylyxp4000s7dr51l4257hn', 'Rested, regardless', 'A concentrated balm-cream with ginseng and peptides for the delicate skin around the eyes.', '{"Smooths the look of fine lines","Rich without milia-prone heaviness","Good under concealer"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Tap a rice-grain amount around the orbital bone with your ring finger, morning and night.', 2690, NULL, 2690, 'PUBLISHED', true, 'tube', '#d9b48d', '#191919', NULL, NULL, NULL, NULL, 4.8, 4, 198, true, '2026-09-03 11:16:19.31', '2026-12-22 11:16:19.318', NULL),
	('cmxylyxvc00657dr54nksr58k', 'snail-eye-dew', 'Snail Eye Dew', 'cmxylyxp1000q7dr5d7ndr5wh', 'Light for the eyes', 'A cooling eye serum with snail mucin that takes down the look of morning puffiness.', '{"Cooling on contact","Light, fast-absorbing","Smooth base for concealer"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Pat one drop around each eye.', 2190, NULL, 2190, 'PUBLISHED', false, 'dropper', '#e9ded6', '#191919', NULL, NULL, NULL, NULL, 4, 2, 64, true, '2026-12-16 11:16:19.319', '2026-12-22 11:16:19.326', NULL),
	('cmxylyxvk006d7dr56apubb9n', 'velvet-tone-lipstick', 'Velvet Tone Lipstick', 'cmxylyxp5000t7dr56n5kk4sj', 'Blurred, not bold', 'A weightless velvet colour made for the blurred Korean lip. Build from a stain to full colour without dryness.', '{"Soft blurred edge","Comfortable for hours","Buildable colour"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Dab in the centre of the lips and blur outward with a fingertip, or apply fully for more colour.', 1590, 1350, 1350, 'PUBLISHED', true, 'lipstick', '#a83a40', '#191919', NULL, NULL, NULL, NULL, 4.7, 3, 477, true, '2026-09-18 11:16:19.327', '2026-12-22 11:16:19.336', NULL),
	('cmxylyxvu006s7dr55x22mx1k', 'glass-skin-cushion', 'Glass Skin Cushion', 'cmxylyxp5000t7dr56n5kk4sj', 'Skin, but polished', 'A dewy cushion foundation that taps on thin and catches light like bare skin. Refill included.', '{"Thin, dewy coverage","Refill included","Easy touch-ups"}', '{Dry,Normal,Combination}', 'Press the puff lightly and tap from the centre of the face outward.', 3250, NULL, 3250, 'PUBLISHED', true, 'cushion', '#f2ddd4', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 266, true, '2026-10-13 11:16:19.337', '2026-12-22 11:16:19.346', NULL),
	('cmxylyxw400787dr5hbczjiql', 'noir-matte-cushion', 'Noir Matte Cushion', 'cmxylyxp5000t7dr56n5kk4sj', 'Soft focus, all day', 'Velvet-matte coverage that stays put through heat and humidity without looking flat.', '{"Velvet-matte finish","Holds in humidity","Refill included"}', '{Oily,Combination}', 'Tap on in thin layers, adding more only where you need it.', 3450, NULL, 3450, 'PUBLISHED', false, 'cushion', '#1d1b1b', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 58, true, '2026-12-04 11:16:19.347', '2026-12-22 11:16:19.357', NULL),
	('cmxylyxwe007k7dr5mx8q4vgr', 'jade-gua-sha', 'Jade Gua Sha', 'cmxylyxp5000t7dr56n5kk4sj', 'Cool stone, slow hands', 'Hand-finished stone, curved for cheekbone, jaw and brow. A two-minute ritual that eases the day out of your face.', '{"Eases tension in the jaw","Helps with morning puffiness","Stays naturally cool"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Over serum or oil, glide upward with light pressure, five strokes on each area. Wash with mild soap.', 1250, NULL, 1250, 'PUBLISHED', true, 'guasha', '#a9c6a2', '#c99a83', NULL, NULL, NULL, NULL, 4.7, 3, 205, true, '2026-09-28 11:16:19.358', '2026-12-22 11:16:19.366', NULL),
	('cmxylyxwo007t7dr5ncpq3o7d', 'rose-quartz-roller', 'Rose Quartz Roller', 'cmxylyxp5000t7dr56n5kk4sj', 'Roll it on', 'A double-ended roller that presses in serum and cools tired skin. Keep it in the fridge.', '{"Cooling double-ended design","Presses in serums","Quiet, smooth roll"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Roll outward and upward over serum for two to three minutes.', 1490, 1290, 1290, 'PUBLISHED', false, 'roller', '#eab7b1', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 119, true, '2026-11-27 11:16:19.367', '2026-12-22 11:16:19.376', NULL)
ON CONFLICT DO NOTHING;
INSERT INTO "ProductVariants" (id, "productId", name, sku, "priceDelta", swatch, sort, active) VALUES
	('cmxylyxq9001j7dr531m9gmxu', 'cmxylyxq8001f7dr55b1wgq21', '30 ml', 'KT-001-1', 0, NULL, 0, true),
	('cmxylyxq9001l7dr5jc0yi2se', 'cmxylyxq8001f7dr55b1wgq21', '50 ml', 'KT-001-2', 1250, NULL, 1, true),
	('cmxylyxqr001t7dr5ke6ajhci', 'cmxylyxqr001p7dr5vaas8gk0', '50 ml', 'KT-002-1', 0, NULL, 0, true),
	('cmxylyxr400227dr5xt2sj139', 'cmxylyxr3001y7dr5s70k3rsi', '30 ml', 'KT-003-1', 0, NULL, 0, true),
	('cmxylyxrh002c7dr58gzzvvb4', 'cmxylyxrg00287dr5y0smxmwf', '150 ml', 'KT-004-1', 0, NULL, 0, true),
	('cmxylyxrq002k7dr50zo1ip6i', 'cmxylyxrq002g7dr5xzvkoobs', '200 ml', 'KT-005-1', 0, NULL, 0, true),
	('cmxylyxrz002t7dr58efkjp9t', 'cmxylyxrz002p7dr581skqf62', '150 ml', 'KT-006-1', 0, NULL, 0, true),
	('cmxylyxsd00337dr59opjgyyf', 'cmxylyxsc002z7dr51wq5qx7c', '120 ml', 'KT-007-1', 0, NULL, 0, true),
	('cmxylyxsm003b7dr51q4rhf6c', 'cmxylyxsm00377dr58d3fvem8', '200 ml', 'KT-008-1', 0, NULL, 0, true),
	('cmxylyxsu003k7dr57ccmrk41', 'cmxylyxsu003g7dr549iw3vn7', '200 ml', 'KT-009-1', 0, NULL, 0, true),
	('cmxylyxt3003u7dr51ugn5ek2', 'cmxylyxt3003q7dr5n3ylxmnt', '50 ml', 'KT-010-1', 0, NULL, 0, true),
	('cmxylyxtc00427dr5lofh71ra', 'cmxylyxtc003y7dr5npih0h9g', '50 ml', 'KT-011-1', 0, NULL, 0, true),
	('cmxylyxtc00447dr5hf52yhf8', 'cmxylyxtc003y7dr5npih0h9g', '80 ml', 'KT-011-2', 1100, NULL, 1, true),
	('cmxylyxtl004d7dr5yvcl4hne', 'cmxylyxtl00497dr5ua4cnvjl', '50 ml', 'KT-012-1', 0, NULL, 0, true),
	('cmxylyxtx004n7dr5xejwsfnp', 'cmxylyxtw004j7dr5p3p513mf', '50 ml', 'KT-013-1', 0, NULL, 0, true),
	('cmxylyxu5004v7dr5zu7ln1l4', 'cmxylyxu5004r7dr5vjlyzi41', '50 ml', 'KT-014-1', 0, NULL, 0, true),
	('cmxylyxud00547dr5kvy9xvgg', 'cmxylyxud00507dr561oj57bv', '1 sheet', 'KT-015-1', 0, NULL, 0, true),
	('cmxylyxud00567dr5p94whau0', 'cmxylyxud00507dr561oj57bv', 'Box of 10', 'KT-015-2', 1950, NULL, 1, true),
	('cmxylyxun005g7dr537l7hete', 'cmxylyxun005c7dr5hn0wtf3c', '1 sheet', 'KT-016-1', 0, NULL, 0, true),
	('cmxylyxun005i7dr57xmerji8', 'cmxylyxun005c7dr5hn0wtf3c', 'Box of 10', 'KT-016-2', 2310, NULL, 1, true),
	('cmxylyxuv005q7dr5ditg0i2w', 'cmxylyxuv005m7dr5v9jpzloo', '70 ml', 'KT-017-1', 0, NULL, 0, true),
	('cmxylyxv3005z7dr5enztee8u', 'cmxylyxv3005v7dr51xnanfcl', '30 ml', 'KT-018-1', 0, NULL, 0, true),
	('cmxylyxvc00697dr5g9u4h0zi', 'cmxylyxvc00657dr54nksr58k', '20 ml', 'KT-019-1', 0, NULL, 0, true),
	('cmxylyxvk006h7dr50min7mfd', 'cmxylyxvk006d7dr56apubb9n', 'Persimmon', 'KT-020-1', 0, '#b4482f', 0, true),
	('cmxylyxvk006j7dr590es81q7', 'cmxylyxvk006d7dr56apubb9n', 'Rosewood', 'KT-020-2', 0, '#a83a40', 1, true),
	('cmxylyxvk006l7dr5qj865dgb', 'cmxylyxvk006d7dr56apubb9n', 'Bare Fig', 'KT-020-3', 0, '#8f4a48', 2, true),
	('cmxylyxvk006n7dr56yesghwp', 'cmxylyxvk006d7dr56apubb9n', 'Peony', 'KT-020-4', 0, '#c65a6a', 3, true),
	('cmxylyxvu006w7dr5pg8gr1g4', 'cmxylyxvu006s7dr55x22mx1k', '21 Ivory', 'KT-021-1', 0, '#edd0b6', 0, true),
	('cmxylyxvu006y7dr58ql52bjh', 'cmxylyxvu006s7dr55x22mx1k', '23 Beige', 'KT-021-2', 0, '#e0b997', 1, true),
	('cmxylyxvu00707dr5td579l74', 'cmxylyxvu006s7dr55x22mx1k', '25 Honey', 'KT-021-3', 0, '#cc9f78', 2, true),
	('cmxylyxvu00727dr54kvhfl1r', 'cmxylyxvu006s7dr55x22mx1k', '27 Amber', 'KT-021-4', 0, '#b28560', 3, true),
	('cmxylyxw5007c7dr5fsmw8ai0', 'cmxylyxw400787dr5hbczjiql', '21 Ivory', 'KT-022-1', 0, '#edd0b6', 0, true),
	('cmxylyxw5007e7dr5krc7zdau', 'cmxylyxw400787dr5hbczjiql', '23 Beige', 'KT-022-2', 0, '#e0b997', 1, true),
	('cmxylyxw5007g7dr5wezho2qz', 'cmxylyxw400787dr5hbczjiql', '25 Honey', 'KT-022-3', 0, '#cc9f78', 2, true),
	('cmxylyxwe007o7dr5edt6a6cc', 'cmxylyxwe007k7dr5mx8q4vgr', 'One size', 'KT-023-1', 0, NULL, 0, true),
	('cmxylyxwo007x7dr5c0w6b2ap', 'cmxylyxwo007t7dr5ncpq3o7d', 'One size', 'KT-024-1', 0, NULL, 0, true)
ON CONFLICT DO NOTHING;
INSERT INTO "Inventory" ("variantId", quantity, "lowStock", "updatedAt") VALUES
	('cmxylyxq9001j7dr531m9gmxu', 42, 5, '2026-12-22 11:16:19.137'),
	('cmxylyxq9001l7dr5jc0yi2se', 18, 5, '2026-12-22 11:16:19.137'),
	('cmxylyxqr001t7dr5ke6ajhci', 64, 5, '2026-12-22 11:16:19.155'),
	('cmxylyxr400227dr5xt2sj139', 27, 5, '2026-12-22 11:16:19.168'),
	('cmxylyxrh002c7dr58gzzvvb4', 55, 5, '2026-12-22 11:16:19.181'),
	('cmxylyxrq002k7dr50zo1ip6i', 48, 5, '2026-12-22 11:16:19.191'),
	('cmxylyxrz002t7dr58efkjp9t', 33, 5, '2026-12-22 11:16:19.2'),
	('cmxylyxsd00337dr59opjgyyf', 72, 5, '2026-12-22 11:16:19.213'),
	('cmxylyxsm003b7dr51q4rhf6c', 39, 5, '2026-12-22 11:16:19.222'),
	('cmxylyxsu003k7dr57ccmrk41', 25, 5, '2026-12-22 11:16:19.23'),
	('cmxylyxt3003u7dr51ugn5ek2', 21, 5, '2026-12-22 11:16:19.239'),
	('cmxylyxtc00427dr5lofh71ra', 46, 5, '2026-12-22 11:16:19.248'),
	('cmxylyxtc00447dr5hf52yhf8', 14, 5, '2026-12-22 11:16:19.248'),
	('cmxylyxtl004d7dr5yvcl4hne', 37, 5, '2026-12-22 11:16:19.257'),
	('cmxylyxtx004n7dr5xejwsfnp', 88, 5, '2026-12-22 11:16:19.269'),
	('cmxylyxu5004v7dr5zu7ln1l4', 4, 5, '2026-12-22 11:16:19.277'),
	('cmxylyxud00547dr5kvy9xvgg', 240, 5, '2026-12-22 11:16:19.285'),
	('cmxylyxud00567dr5p94whau0', 32, 5, '2026-12-22 11:16:19.285'),
	('cmxylyxun005g7dr537l7hete', 160, 5, '2026-12-22 11:16:19.295'),
	('cmxylyxun005i7dr57xmerji8', 20, 5, '2026-12-22 11:16:19.295'),
	('cmxylyxuv005q7dr5ditg0i2w', 0, 5, '2026-12-22 11:16:19.303'),
	('cmxylyxv3005z7dr5enztee8u', 29, 5, '2026-12-22 11:16:19.311'),
	('cmxylyxvc00697dr5g9u4h0zi', 31, 5, '2026-12-22 11:16:19.32'),
	('cmxylyxvk006h7dr50min7mfd', 24, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvk006j7dr590es81q7', 30, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvk006l7dr5qj865dgb', 3, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvk006n7dr56yesghwp', 19, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvu006w7dr5pg8gr1g4', 16, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxvu006y7dr58ql52bjh', 22, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxvu00707dr5td579l74', 20, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxvu00727dr54kvhfl1r', 18, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxw5007c7dr5fsmw8ai0', 12, 5, '2026-12-22 11:16:19.349'),
	('cmxylyxw5007e7dr5krc7zdau', 15, 5, '2026-12-22 11:16:19.349'),
	('cmxylyxw5007g7dr5wezho2qz', 11, 5, '2026-12-22 11:16:19.349'),
	('cmxylyxwe007o7dr5edt6a6cc', 40, 5, '2026-12-22 11:16:19.359'),
	('cmxylyxwo007x7dr5c0w6b2ap', 26, 5, '2026-12-22 11:16:19.368')
ON CONFLICT DO NOTHING;
INSERT INTO "ProductImages" (id, "productId", url, alt, sort) VALUES
	('cmxylyxq9001g7dr5iplmwjhr', 'cmxylyxq8001f7dr55b1wgq21', '/products/rose-petal-serum-1.webp', 'Rose Petal Radiance Serum', 1),
	('cmxylyxq9001h7dr5t8lu4fd7', 'cmxylyxq8001f7dr55b1wgq21', '/products/rose-petal-serum-2.webp', 'Rose Petal Radiance Serum on a plinth with petals', 2),
	('cmxylyxq9001i7dr5o7lznqhh', 'cmxylyxq8001f7dr55b1wgq21', '/products/rose-petal-serum-3.webp', 'Rose Petal Radiance Serum, close view', 3),
	('cmxylyxqr001q7dr5zpahgwac', 'cmxylyxqr001p7dr5vaas8gk0', '/products/snail-dew-essence-1.webp', 'Snail Dew Essence', 1),
	('cmxylyxqr001r7dr55jrvi3um', 'cmxylyxqr001p7dr5vaas8gk0', '/products/snail-dew-essence-2.webp', 'Snail Dew Essence on a plinth with petals', 2),
	('cmxylyxqr001s7dr5tnk7q84g', 'cmxylyxqr001p7dr5vaas8gk0', '/products/snail-dew-essence-3.webp', 'Snail Dew Essence, close view', 3),
	('cmxylyxr4001z7dr5j11gcji5', 'cmxylyxr3001y7dr5s70k3rsi', '/products/propolis-honey-ampoule-1.webp', 'Propolis Honey Ampoule', 1),
	('cmxylyxr400207dr5p8ew3daa', 'cmxylyxr3001y7dr5s70k3rsi', '/products/propolis-honey-ampoule-2.webp', 'Propolis Honey Ampoule on a plinth with petals', 2),
	('cmxylyxr400217dr5tv2e9j6h', 'cmxylyxr3001y7dr5s70k3rsi', '/products/propolis-honey-ampoule-3.webp', 'Propolis Honey Ampoule, close view', 3),
	('cmxylyxrh00297dr52pp2e7gd', 'cmxylyxrg00287dr5y0smxmwf', '/products/rice-water-toner-1.webp', 'Rice Water Bright Toner', 1),
	('cmxylyxrh002a7dr5xjotmk5c', 'cmxylyxrg00287dr5y0smxmwf', '/products/rice-water-toner-2.webp', 'Rice Water Bright Toner on a plinth with petals', 2),
	('cmxylyxrh002b7dr5ty5x4ubm', 'cmxylyxrg00287dr5y0smxmwf', '/products/rice-water-toner-3.webp', 'Rice Water Bright Toner, close view', 3),
	('cmxylyxrq002h7dr5s2f4216i', 'cmxylyxrq002g7dr5xzvkoobs', '/products/centella-calm-toner-1.webp', 'Centella Calm Toner', 1),
	('cmxylyxrq002i7dr5vb9n5p28', 'cmxylyxrq002g7dr5xzvkoobs', '/products/centella-calm-toner-2.webp', 'Centella Calm Toner on a plinth with petals', 2),
	('cmxylyxrq002j7dr5ysp0g2xc', 'cmxylyxrq002g7dr5xzvkoobs', '/products/centella-calm-toner-3.webp', 'Centella Calm Toner, close view', 3),
	('cmxylyxrz002q7dr5uwhckgvj', 'cmxylyxrz002p7dr581skqf62', '/products/cloud-hydra-toner-1.webp', 'Cloud Hydra Toner', 1),
	('cmxylyxrz002r7dr5fz11jqwt', 'cmxylyxrz002p7dr581skqf62', '/products/cloud-hydra-toner-2.webp', 'Cloud Hydra Toner on a plinth with petals', 2),
	('cmxylyxrz002s7dr5r0jx9gm7', 'cmxylyxrz002p7dr581skqf62', '/products/cloud-hydra-toner-3.webp', 'Cloud Hydra Toner, close view', 3),
	('cmxylyxsd00307dr5w3zcg72x', 'cmxylyxsc002z7dr51wq5qx7c', '/products/petal-foam-cleanser-1.webp', 'Petal Foam Cleanser', 1),
	('cmxylyxsd00317dr56uubetp5', 'cmxylyxsc002z7dr51wq5qx7c', '/products/petal-foam-cleanser-2.webp', 'Petal Foam Cleanser on a plinth with petals', 2),
	('cmxylyxsd00327dr5qt2rkmyk', 'cmxylyxsc002z7dr51wq5qx7c', '/products/petal-foam-cleanser-3.webp', 'Petal Foam Cleanser, close view', 3),
	('cmxylyxsm00387dr5i7hys23a', 'cmxylyxsm00377dr58d3fvem8', '/products/green-leaf-gel-wash-1.webp', 'Green Leaf Gel Wash', 1),
	('cmxylyxsm00397dr53vcab7xc', 'cmxylyxsm00377dr58d3fvem8', '/products/green-leaf-gel-wash-2.webp', 'Green Leaf Gel Wash on a plinth with petals', 2),
	('cmxylyxsm003a7dr59jtuqmjm', 'cmxylyxsm00377dr58d3fvem8', '/products/green-leaf-gel-wash-3.webp', 'Green Leaf Gel Wash, close view', 3),
	('cmxylyxsu003h7dr57h1v3g4r', 'cmxylyxsu003g7dr549iw3vn7', '/products/camellia-cleansing-milk-1.webp', 'Camellia Cleansing Milk', 1),
	('cmxylyxsu003i7dr5mwn4pydk', 'cmxylyxsu003g7dr549iw3vn7', '/products/camellia-cleansing-milk-2.webp', 'Camellia Cleansing Milk on a plinth with petals', 2),
	('cmxylyxsu003j7dr50o88ahs8', 'cmxylyxsu003g7dr549iw3vn7', '/products/camellia-cleansing-milk-3.webp', 'Camellia Cleansing Milk, close view', 3),
	('cmxylyxt3003r7dr5zwc2r6fu', 'cmxylyxt3003q7dr5n3ylxmnt', '/products/ginseng-renewal-cream-1.webp', 'Ginseng Renewal Cream', 1),
	('cmxylyxt3003s7dr5lyx166sm', 'cmxylyxt3003q7dr5n3ylxmnt', '/products/ginseng-renewal-cream-2.webp', 'Ginseng Renewal Cream on a plinth with petals', 2),
	('cmxylyxt3003t7dr5d767vxhs', 'cmxylyxt3003q7dr5n3ylxmnt', '/products/ginseng-renewal-cream-3.webp', 'Ginseng Renewal Cream, close view', 3),
	('cmxylyxtc003z7dr5ofafke6u', 'cmxylyxtc003y7dr5npih0h9g', '/products/barrier-cloud-cream-1.webp', 'Barrier Cloud Cream', 1),
	('cmxylyxtc00407dr51jftimis', 'cmxylyxtc003y7dr5npih0h9g', '/products/barrier-cloud-cream-2.webp', 'Barrier Cloud Cream on a plinth with petals', 2),
	('cmxylyxtc00417dr5p812niix', 'cmxylyxtc003y7dr5npih0h9g', '/products/barrier-cloud-cream-3.webp', 'Barrier Cloud Cream, close view', 3),
	('cmxylyxtl004a7dr5ctdus73c', 'cmxylyxtl00497dr5ua4cnvjl', '/products/dew-water-gel-1.webp', 'Dew Water Gel', 1),
	('cmxylyxtl004b7dr5jnnx3ph9', 'cmxylyxtl00497dr5ua4cnvjl', '/products/dew-water-gel-2.webp', 'Dew Water Gel on a plinth with petals', 2),
	('cmxylyxtl004c7dr5vlc9k2va', 'cmxylyxtl00497dr5ua4cnvjl', '/products/dew-water-gel-3.webp', 'Dew Water Gel, close view', 3),
	('cmxylyxtw004k7dr5ook4cp38', 'cmxylyxtw004j7dr5p3p513mf', '/products/silk-veil-sunscreen-1.webp', 'Silk Veil Sunscreen SPF 50+', 1),
	('cmxylyxtw004l7dr5hn5xp1hm', 'cmxylyxtw004j7dr5p3p513mf', '/products/silk-veil-sunscreen-2.webp', 'Silk Veil Sunscreen SPF 50+ on a plinth with petals', 2),
	('cmxylyxtw004m7dr54wkt101c', 'cmxylyxtw004j7dr5p3p513mf', '/products/silk-veil-sunscreen-3.webp', 'Silk Veil Sunscreen SPF 50+, close view', 3),
	('cmxylyxu5004s7dr5q7j6aela', 'cmxylyxu5004r7dr5vjlyzi41', '/products/tone-up-sun-cream-1.webp', 'Rosy Tone-Up Sun Cream', 1),
	('cmxylyxu5004t7dr5h45l9z4o', 'cmxylyxu5004r7dr5vjlyzi41', '/products/tone-up-sun-cream-2.webp', 'Rosy Tone-Up Sun Cream on a plinth with petals', 2),
	('cmxylyxu5004u7dr53ub5guz4', 'cmxylyxu5004r7dr5vjlyzi41', '/products/tone-up-sun-cream-3.webp', 'Rosy Tone-Up Sun Cream, close view', 3),
	('cmxylyxud00517dr5yw0qcdp3', 'cmxylyxud00507dr561oj57bv', '/products/rice-glow-sheet-mask-1.webp', 'Rice Glow Sheet Mask', 1),
	('cmxylyxud00527dr51z8tclnq', 'cmxylyxud00507dr561oj57bv', '/products/rice-glow-sheet-mask-2.webp', 'Rice Glow Sheet Mask on a plinth with petals', 2),
	('cmxylyxud00537dr5yuom0nf2', 'cmxylyxud00507dr561oj57bv', '/products/rice-glow-sheet-mask-3.webp', 'Rice Glow Sheet Mask, close view', 3),
	('cmxylyxun005d7dr5amtu02jv', 'cmxylyxun005c7dr5hn0wtf3c', '/products/midnight-rose-mask-1.webp', 'Midnight Rose Mask', 1),
	('cmxylyxun005e7dr5zi5kdjvc', 'cmxylyxun005c7dr5hn0wtf3c', '/products/midnight-rose-mask-2.webp', 'Midnight Rose Mask on a plinth with petals', 2),
	('cmxylyxun005f7dr5cihmtgmn', 'cmxylyxun005c7dr5hn0wtf3c', '/products/midnight-rose-mask-3.webp', 'Midnight Rose Mask, close view', 3),
	('cmxylyxuv005n7dr59v6lzgry', 'cmxylyxuv005m7dr5v9jpzloo', '/products/honey-sleeping-mask-1.webp', 'Honey Sleeping Mask', 1),
	('cmxylyxuv005o7dr5olbe9crg', 'cmxylyxuv005m7dr5v9jpzloo', '/products/honey-sleeping-mask-2.webp', 'Honey Sleeping Mask on a plinth with petals', 2),
	('cmxylyxuv005p7dr5nn8jt5cr', 'cmxylyxuv005m7dr5v9jpzloo', '/products/honey-sleeping-mask-3.webp', 'Honey Sleeping Mask, close view', 3),
	('cmxylyxv3005w7dr5obckq441', 'cmxylyxv3005v7dr51xnanfcl', '/products/ginseng-eye-cream-1.webp', 'Ginseng Eye Cream', 1),
	('cmxylyxv3005x7dr5xymt9x5i', 'cmxylyxv3005v7dr51xnanfcl', '/products/ginseng-eye-cream-2.webp', 'Ginseng Eye Cream on a plinth with petals', 2),
	('cmxylyxv3005y7dr5uyx2woig', 'cmxylyxv3005v7dr51xnanfcl', '/products/ginseng-eye-cream-3.webp', 'Ginseng Eye Cream, close view', 3),
	('cmxylyxvc00667dr5edh8z3kf', 'cmxylyxvc00657dr54nksr58k', '/products/snail-eye-dew-1.webp', 'Snail Eye Dew', 1),
	('cmxylyxvc00677dr53hpb61l0', 'cmxylyxvc00657dr54nksr58k', '/products/snail-eye-dew-2.webp', 'Snail Eye Dew on a plinth with petals', 2),
	('cmxylyxvc00687dr59zfkggny', 'cmxylyxvc00657dr54nksr58k', '/products/snail-eye-dew-3.webp', 'Snail Eye Dew, close view', 3),
	('cmxylyxvk006e7dr57mepsqeb', 'cmxylyxvk006d7dr56apubb9n', '/products/velvet-tone-lipstick-1.webp', 'Velvet Tone Lipstick', 1),
	('cmxylyxvk006f7dr5xo919ok4', 'cmxylyxvk006d7dr56apubb9n', '/products/velvet-tone-lipstick-2.webp', 'Velvet Tone Lipstick on a plinth with petals', 2),
	('cmxylyxvk006g7dr5nqe7jhby', 'cmxylyxvk006d7dr56apubb9n', '/products/velvet-tone-lipstick-3.webp', 'Velvet Tone Lipstick, close view', 3),
	('cmxylyxvu006t7dr5rsp4wpa3', 'cmxylyxvu006s7dr55x22mx1k', '/products/glass-skin-cushion-1.webp', 'Glass Skin Cushion', 1),
	('cmxylyxvu006u7dr5g9j9whbr', 'cmxylyxvu006s7dr55x22mx1k', '/products/glass-skin-cushion-2.webp', 'Glass Skin Cushion on a plinth with petals', 2),
	('cmxylyxvu006v7dr5gg9fn23t', 'cmxylyxvu006s7dr55x22mx1k', '/products/glass-skin-cushion-3.webp', 'Glass Skin Cushion, close view', 3),
	('cmxylyxw400797dr5ppv3yfpe', 'cmxylyxw400787dr5hbczjiql', '/products/noir-matte-cushion-1.webp', 'Noir Matte Cushion', 1),
	('cmxylyxw4007a7dr5xxf72yj0', 'cmxylyxw400787dr5hbczjiql', '/products/noir-matte-cushion-2.webp', 'Noir Matte Cushion on a plinth with petals', 2),
	('cmxylyxw4007b7dr5hy5lck62', 'cmxylyxw400787dr5hbczjiql', '/products/noir-matte-cushion-3.webp', 'Noir Matte Cushion, close view', 3),
	('cmxylyxwe007l7dr5e83ut642', 'cmxylyxwe007k7dr5mx8q4vgr', '/products/jade-gua-sha-1.webp', 'Jade Gua Sha', 1),
	('cmxylyxwe007m7dr5h1f1de7b', 'cmxylyxwe007k7dr5mx8q4vgr', '/products/jade-gua-sha-2.webp', 'Jade Gua Sha on a plinth with petals', 2),
	('cmxylyxwe007n7dr58v7pfmmf', 'cmxylyxwe007k7dr5mx8q4vgr', '/products/jade-gua-sha-3.webp', 'Jade Gua Sha, close view', 3),
	('cmxylyxwo007u7dr5dlzpzzux', 'cmxylyxwo007t7dr5ncpq3o7d', '/products/rose-quartz-roller-1.webp', 'Rose Quartz Roller', 1),
	('cmxylyxwo007v7dr5hwgvw4mc', 'cmxylyxwo007t7dr5ncpq3o7d', '/products/rose-quartz-roller-2.webp', 'Rose Quartz Roller on a plinth with petals', 2),
	('cmxylyxwo007w7dr5kldtyml0', 'cmxylyxwo007t7dr5ncpq3o7d', '/products/rose-quartz-roller-3.webp', 'Rose Quartz Roller, close view', 3)
ON CONFLICT DO NOTHING;
INSERT INTO "ProductIngredient" ("productId", "ingredientId", sort) VALUES
	('cmxylyxq8001f7dr55b1wgq21', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxq8001f7dr55b1wgq21', 'cmxylyxq3001b7dr5kk37trdz', 0),
	('cmxylyxqr001p7dr5vaas8gk0', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxqr001p7dr5vaas8gk0', 'cmxylyxpz00187dr5tb815o7l', 0),
	('cmxylyxr3001y7dr5s70k3rsi', 'cmxylyxq100197dr52gf5ua2z', 1),
	('cmxylyxr3001y7dr5s70k3rsi', 'cmxylyxq6001e7dr58d3ukjxc', 0),
	('cmxylyxrg00287dr5y0smxmwf', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxrg00287dr5y0smxmwf', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxrq002g7dr5xzvkoobs', 'cmxylyxq100197dr52gf5ua2z', 0),
	('cmxylyxrz002p7dr581skqf62', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxsc002z7dr51wq5qx7c', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxsm00377dr58d3fvem8', 'cmxylyxq100197dr52gf5ua2z', 0),
	('cmxylyxsu003g7dr549iw3vn7', 'cmxylyxq5001d7dr5ujc6kn95', 0),
	('cmxylyxt3003q7dr5n3ylxmnt', 'cmxylyxq4001c7dr5qcdm1evf', 1),
	('cmxylyxt3003q7dr5n3ylxmnt', 'cmxylyxq5001d7dr5ujc6kn95', 0),
	('cmxylyxtc003y7dr5npih0h9g', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxtc003y7dr5npih0h9g', 'cmxylyxq100197dr52gf5ua2z', 0),
	('cmxylyxtl00497dr5ua4cnvjl', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxtl00497dr5ua4cnvjl', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxtw004j7dr5p3p513mf', 'cmxylyxq100197dr52gf5ua2z', 1),
	('cmxylyxtw004j7dr5p3p513mf', 'cmxylyxq3001b7dr5kk37trdz', 0),
	('cmxylyxu5004r7dr5vjlyzi41', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxu5004r7dr5vjlyzi41', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxud00507dr561oj57bv', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxud00507dr561oj57bv', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxun005c7dr5hn0wtf3c', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxuv005m7dr5v9jpzloo', 'cmxylyxq6001e7dr58d3ukjxc', 0),
	('cmxylyxv3005v7dr51xnanfcl', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxv3005v7dr51xnanfcl', 'cmxylyxq5001d7dr5ujc6kn95', 0),
	('cmxylyxvc00657dr54nksr58k', 'cmxylyxpz00187dr5tb815o7l', 0),
	('cmxylyxvk006d7dr56apubb9n', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxvu006s7dr55x22mx1k', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxvu006s7dr55x22mx1k', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxw400787dr5hbczjiql', 'cmxylyxq3001b7dr5kk37trdz', 0)
ON CONFLICT DO NOTHING;
INSERT INTO "Reviews" (id, "productId", "userId", "authorName", rating, title, body, status, verified, "isDemo", "createdAt") VALUES
	('cmxylyxqm001n7dr5rz96pzo3', 'cmxylyxq8001f7dr55b1wgq21', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-18 11:16:19.149'),
	('cmxylyxqm001o7dr5j5lhooy3', 'cmxylyxq8001f7dr55b1wgq21', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-12-07 11:16:19.149'),
	('cmxylyxqz001v7dr59za8chwk', 'cmxylyxqr001p7dr5vaas8gk0', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-17 11:16:19.162'),
	('cmxylyxqz001w7dr5d6xkvmj0', 'cmxylyxqr001p7dr5vaas8gk0', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-12-06 11:16:19.162'),
	('cmxylyxqz001x7dr5y6qe3r39', 'cmxylyxqr001p7dr5vaas8gk0', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-25 11:16:19.162'),
	('cmxylyxrc00247dr513q8kifk', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-16 11:16:19.175'),
	('cmxylyxrc00257dr5it24ywi9', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-05 11:16:19.175'),
	('cmxylyxrc00267dr5edm0zryh', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-24 11:16:19.175'),
	('cmxylyxrc00277dr5tq6n6uem', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-13 11:16:19.175'),
	('cmxylyxrn002e7dr565rqfsnf', 'cmxylyxrg00287dr5y0smxmwf', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-15 11:16:19.186'),
	('cmxylyxrn002f7dr5jsdzhmay', 'cmxylyxrg00287dr5y0smxmwf', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-04 11:16:19.186'),
	('cmxylyxrw002m7dr5lcmbhuy1', 'cmxylyxrq002g7dr5xzvkoobs', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-12-14 11:16:19.195'),
	('cmxylyxrw002n7dr5aqtvd361', 'cmxylyxrq002g7dr5xzvkoobs', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-03 11:16:19.195'),
	('cmxylyxrw002o7dr52lrna1pb', 'cmxylyxrq002g7dr5xzvkoobs', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-22 11:16:19.195'),
	('cmxylyxs8002v7dr5qgtp44qc', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-12-13 11:16:19.208'),
	('cmxylyxs8002w7dr5ontdfdtm', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-02 11:16:19.208'),
	('cmxylyxs8002x7dr5ahwiv1f0', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-21 11:16:19.208'),
	('cmxylyxs8002y7dr5u8ms7xq2', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-10 11:16:19.208'),
	('cmxylyxsi00357dr52z2yszl4', 'cmxylyxsc002z7dr51wq5qx7c', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-12-12 11:16:19.218'),
	('cmxylyxsi00367dr5hy20jaz0', 'cmxylyxsc002z7dr51wq5qx7c', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-12-01 11:16:19.218'),
	('cmxylyxsr003d7dr5xrra1szv', 'cmxylyxsm00377dr58d3fvem8', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-11 11:16:19.226'),
	('cmxylyxsr003e7dr5il2719ol', 'cmxylyxsm00377dr58d3fvem8', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-30 11:16:19.226'),
	('cmxylyxsr003f7dr5uihff70d', 'cmxylyxsm00377dr58d3fvem8', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-19 11:16:19.226'),
	('cmxylyxsz003m7dr5mslbi96u', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-10 11:16:19.235'),
	('cmxylyxsz003n7dr53b8gtc6q', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-29 11:16:19.235'),
	('cmxylyxsz003o7dr5c2z0o7va', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-18 11:16:19.235'),
	('cmxylyxsz003p7dr51ctozlv5', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-07 11:16:19.235'),
	('cmxylyxt9003w7dr57gcv9f2a', 'cmxylyxt3003q7dr5n3ylxmnt', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-09 11:16:19.244'),
	('cmxylyxt9003x7dr5ncrgo2no', 'cmxylyxt3003q7dr5n3ylxmnt', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-28 11:16:19.244'),
	('cmxylyxti00467dr566x6r6fr', 'cmxylyxtc003y7dr5npih0h9g', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-08 11:16:19.253'),
	('cmxylyxti00477dr5f29myx81', 'cmxylyxtc003y7dr5npih0h9g', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-27 11:16:19.253'),
	('cmxylyxti00487dr5gpqxbtt2', 'cmxylyxtc003y7dr5npih0h9g', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-16 11:16:19.253'),
	('cmxylyxtt004f7dr55ytl98jd', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-12-07 11:16:19.264'),
	('cmxylyxtt004g7dr5s84nztc2', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-26 11:16:19.264'),
	('cmxylyxtt004h7dr5v4hq9gtg', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-15 11:16:19.264'),
	('cmxylyxtt004i7dr5jgwg1zn8', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-04 11:16:19.264'),
	('cmxylyxu1004p7dr5rjwb72iq', 'cmxylyxtw004j7dr5p3p513mf', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-12-06 11:16:19.273'),
	('cmxylyxu1004q7dr56tq55gdo', 'cmxylyxtw004j7dr5p3p513mf', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-25 11:16:19.273'),
	('cmxylyxu9004x7dr5yarxs6xb', 'cmxylyxu5004r7dr5vjlyzi41', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-12-05 11:16:19.281'),
	('cmxylyxu9004y7dr5b7ein9aj', 'cmxylyxu5004r7dr5vjlyzi41', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-24 11:16:19.281'),
	('cmxylyxu9004z7dr5jv9ffcqa', 'cmxylyxu5004r7dr5vjlyzi41', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-13 11:16:19.281'),
	('cmxylyxuj00587dr5734lb3cb', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-04 11:16:19.291'),
	('cmxylyxuj00597dr5x21u1y1a', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-23 11:16:19.291'),
	('cmxylyxuj005a7dr54k6048nx', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-12 11:16:19.291'),
	('cmxylyxuj005b7dr5so9l7jhu', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-01 11:16:19.291'),
	('cmxylyxus005k7dr5swno46jl', 'cmxylyxun005c7dr5hn0wtf3c', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-03 11:16:19.299'),
	('cmxylyxus005l7dr5inecxex1', 'cmxylyxun005c7dr5hn0wtf3c', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-22 11:16:19.299'),
	('cmxylyxuz005s7dr5vr4w4vgr', 'cmxylyxuv005m7dr5v9jpzloo', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-02 11:16:19.307'),
	('cmxylyxuz005t7dr5gbcca9m8', 'cmxylyxuv005m7dr5v9jpzloo', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-21 11:16:19.307'),
	('cmxylyxuz005u7dr5oyn3h45j', 'cmxylyxuv005m7dr5v9jpzloo', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-10 11:16:19.307'),
	('cmxylyxv800617dr5ixzkx0tl', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-01 11:16:19.315'),
	('cmxylyxv800627dr5baxj5fui', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-20 11:16:19.315'),
	('cmxylyxv800637dr5pns1c6y9', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-09 11:16:19.315'),
	('cmxylyxv800647dr5imb1t59b', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-10-29 11:16:19.315'),
	('cmxylyxvg006b7dr5zlrpont8', 'cmxylyxvc00657dr54nksr58k', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-30 11:16:19.324'),
	('cmxylyxvg006c7dr5pjvult5g', 'cmxylyxvc00657dr54nksr58k', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-19 11:16:19.324'),
	('cmxylyxvq006p7dr5t17q4oib', 'cmxylyxvk006d7dr56apubb9n', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-29 11:16:19.333'),
	('cmxylyxvq006q7dr5nw4ddxbw', 'cmxylyxvk006d7dr56apubb9n', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-18 11:16:19.333'),
	('cmxylyxvq006r7dr50df6ad98', 'cmxylyxvk006d7dr56apubb9n', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-07 11:16:19.333'),
	('cmxylyxw000747dr55kh6rwel', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-28 11:16:19.344'),
	('cmxylyxw000757dr55sqsec3i', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-17 11:16:19.344'),
	('cmxylyxw000767dr5u8a4ob1j', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-06 11:16:19.344'),
	('cmxylyxw000777dr5mdo1zat4', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-10-26 11:16:19.344'),
	('cmxylyxwa007i7dr5j7ok58qa', 'cmxylyxw400787dr5hbczjiql', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-27 11:16:19.354'),
	('cmxylyxwa007j7dr565x7m58u', 'cmxylyxw400787dr5hbczjiql', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-16 11:16:19.354'),
	('cmxylyxwj007q7dr53zuzs8cf', 'cmxylyxwe007k7dr5mx8q4vgr', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-26 11:16:19.363'),
	('cmxylyxwj007r7dr5qanzbdyq', 'cmxylyxwe007k7dr5mx8q4vgr', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-15 11:16:19.363'),
	('cmxylyxwj007s7dr5e5ll4kj1', 'cmxylyxwe007k7dr5mx8q4vgr', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-04 11:16:19.363'),
	('cmxylyxws007z7dr5fqcjz9i5', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-25 11:16:19.372'),
	('cmxylyxws00807dr5cco33bvr', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-14 11:16:19.372'),
	('cmxylyxws00817dr5mf692dgj', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-03 11:16:19.372'),
	('cmxylyxws00827dr5q9f5wwt6', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-10-23 11:16:19.372')
ON CONFLICT DO NOTHING;
INSERT INTO "Settings" (key, value, "updatedAt") VALUES
	('site', '{"aboutBody": "Korean Tone began with a simple frustration: finding honest Korean skincare in Bangladesh without guessing where it came from or how it had been stored.\n\nWe work with a short list of Korean labels and choose for our weather first. If a cream feels heavy in July in Dhaka, it doesn''t make the shelf.\n\nEvery parcel is packed by hand, and every question is answered by a person. Tell us about your skin and we''ll tell you what we would use, even if it''s only one product."}', '2026-12-22 11:16:19.407'),
	('policies', '{"terms": "By placing an order you confirm that your details are correct and that you are able to pay for it.\n\n## Prices\nPrices are in Bangladeshi taka and include VAT where it applies. We may correct an obvious pricing error before dispatch, and will contact you first.\n\n## Orders\nAn order is accepted when we confirm it. If an item is unavailable we''ll contact you and refund anything you''ve paid.", "privacy": "We collect the details you give us (name, phone, email and address) to deliver your order and answer your questions.\n\n## Order safety\nWith each order, and each time you sign in, we save your IP address and the type of device you use. If your browser shares it, we also save the battery level, screen size, language and time zone with the order. We use this to stop fake orders and to reach you for delivery.\n\n## Location\nIf you agree at checkout, we save your location with the order so the courier can find you. To turn it into an address, the position is sent to the OpenStreetMap address service. You can say no and type your address instead.\n\n## Notifications\nIf you allow notifications, we send you delivery updates and offers. You can turn them off in your browser at any time.\n\n## Payments\nPayments are processed by bKash, Nagad or SSLCommerz. We never see or store your card number or PIN.\n\n## Cookies and advertising\nWe use cookies to keep you signed in and to remember your bag. If our Meta Pixel is active, Meta receives information about pages viewed and purchases, including hashed contact details for orders, so that we can measure our advertising.\n\n## Your choices\nContact us at any time to see, correct or delete your information.", "returns": "If something arrives damaged, incorrect or faulty, contact us within 3 days of delivery with your order number and a photo. We''ll replace it or refund you.\n\n## Opened products\nFor hygiene reasons we can''t accept opened skincare or makeup unless it is faulty.\n\n## Refunds\nRefunds go back to the payment method you used. Cash on Delivery orders are refunded by bKash or Nagad.", "shipping": "We deliver across Bangladesh by courier.\n\n## Delivery times\n- Inside Dhaka: 1–2 working days\n- Outside Dhaka: 3–5 working days\n\nThe exact charge for your district is shown at checkout before you place the order.\n\n## Tracking\nOpen the Track order page and enter the phone number you ordered with. Once your parcel leaves us, the courier''s own tracking link appears there."}', '2026-12-22 11:16:19.407'),
	('popup', '{"on": true}', '2026-12-22 11:16:19.407')
ON CONFLICT DO NOTHING;
INSERT INTO "_CategoryToProduct" ("A", "B") VALUES
	('cmxylyxpf000x7dr5osrgkvvs', 'cmxylyxq8001f7dr55b1wgq21'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxq8001f7dr55b1wgq21'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxq8001f7dr55b1wgq21'),
	('cmxylyxpf000x7dr5osrgkvvs', 'cmxylyxqr001p7dr5vaas8gk0'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxqr001p7dr5vaas8gk0'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxqr001p7dr5vaas8gk0'),
	('cmxylyxpf000x7dr5osrgkvvs', 'cmxylyxr3001y7dr5s70k3rsi'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxr3001y7dr5s70k3rsi'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxr3001y7dr5s70k3rsi'),
	('cmxylyxpc000w7dr5lzh9s4vb', 'cmxylyxrg00287dr5y0smxmwf'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxrg00287dr5y0smxmwf'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxrg00287dr5y0smxmwf'),
	('cmxylyxpc000w7dr5lzh9s4vb', 'cmxylyxrq002g7dr5xzvkoobs'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxrq002g7dr5xzvkoobs'),
	('cmxylyxpc000w7dr5lzh9s4vb', 'cmxylyxrz002p7dr581skqf62'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxrz002p7dr581skqf62'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxrz002p7dr581skqf62'),
	('cmxylyxp8000v7dr5a55aob26', 'cmxylyxsc002z7dr51wq5qx7c'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxsc002z7dr51wq5qx7c'),
	('cmxylyxp8000v7dr5a55aob26', 'cmxylyxsm00377dr58d3fvem8'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxsm00377dr58d3fvem8'),
	('cmxylyxp8000v7dr5a55aob26', 'cmxylyxsu003g7dr549iw3vn7'),
	('cmxylyxph000y7dr51nm00dq1', 'cmxylyxt3003q7dr5n3ylxmnt'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxt3003q7dr5n3ylxmnt'),
	('cmxylyxph000y7dr51nm00dq1', 'cmxylyxtc003y7dr5npih0h9g'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxtc003y7dr5npih0h9g'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxtc003y7dr5npih0h9g'),
	('cmxylyxph000y7dr51nm00dq1', 'cmxylyxtl00497dr5ua4cnvjl'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxtl00497dr5ua4cnvjl'),
	('cmxylyxpk000z7dr5fmvaplkk', 'cmxylyxtw004j7dr5p3p513mf'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxtw004j7dr5p3p513mf'),
	('cmxylyxpk000z7dr5fmvaplkk', 'cmxylyxu5004r7dr5vjlyzi41'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxu5004r7dr5vjlyzi41'),
	('cmxylyxpm00107dr5zpk8db65', 'cmxylyxud00507dr561oj57bv'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxud00507dr561oj57bv'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxud00507dr561oj57bv'),
	('cmxylyxpm00107dr5zpk8db65', 'cmxylyxun005c7dr5hn0wtf3c'),
	('cmxylyxpm00107dr5zpk8db65', 'cmxylyxuv005m7dr5v9jpzloo'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxuv005m7dr5v9jpzloo'),
	('cmxylyxpo00117dr5i7rkn1dt', 'cmxylyxv3005v7dr51xnanfcl'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxv3005v7dr51xnanfcl'),
	('cmxylyxpo00117dr5i7rkn1dt', 'cmxylyxvc00657dr54nksr58k'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxvc00657dr54nksr58k'),
	('cmxylyxps00127dr5hzubmgwy', 'cmxylyxvk006d7dr56apubb9n'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxvk006d7dr56apubb9n'),
	('cmxylyxps00127dr5hzubmgwy', 'cmxylyxvu006s7dr55x22mx1k'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxvu006s7dr55x22mx1k'),
	('cmxylyxps00127dr5hzubmgwy', 'cmxylyxw400787dr5hbczjiql'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxw400787dr5hbczjiql'),
	('cmxylyxpt00137dr55envmr6d', 'cmxylyxwe007k7dr5mx8q4vgr'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxwe007k7dr5mx8q4vgr'),
	('cmxylyxpt00137dr55envmr6d', 'cmxylyxwo007t7dr5ncpq3o7d'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxwo007t7dr5ncpq3o7d')
ON CONFLICT DO NOTHING;
end if;
end $kt$;
-- Dhaka 80, outside 120. A charge you already changed yourself is left alone.
update "ShippingZone" set charge = 80 where name = 'Inside Dhaka' and charge = 70;
-- With every payment method off nobody could order, so Cash on Delivery is switched on.
update "Settings" set value = value || '{"COD": true}' where key = 'payments' and not coalesce((value ->> 'COD')::boolean, true) and not coalesce((value ->> 'BKASH')::boolean, true) and not coalesce((value ->> 'NAGAD')::boolean, true) and not coalesce((value ->> 'SSLCOMMERZ')::boolean, true);
select 'Update finished' as result, (select count(*) from "Products") as products, (select count(*) from "HomepageSections") as homepage_sections, (select string_agg(name || ' ' || charge, ', ' order by sort) from "ShippingZone" where active) as delivery;
