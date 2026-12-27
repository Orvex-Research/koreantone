-- Only for later updates: renews the rules without touching your data.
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
