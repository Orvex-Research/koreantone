-- KOREAN TONE: deletes the sample products, reviews, orders and brands, and turns on reviews without signing in. Paste into Supabase > SQL Editor > New query and press Run.
-- This cannot be undone. Products you added yourself, real orders, customers, categories, pages and settings stay. It can be run again without harm.
update "Products" set "isDemo" = false where "isDemo" and name <> all (array['Rose Petal Radiance Serum', 'Snail Dew Essence', 'Propolis Honey Ampoule', 'Rice Water Bright Toner', 'Centella Calm Toner', 'Cloud Hydra Toner', 'Petal Foam Cleanser', 'Green Leaf Gel Wash', 'Camellia Cleansing Milk', 'Ginseng Renewal Cream', 'Barrier Cloud Cream', 'Dew Water Gel', 'Silk Veil Sunscreen SPF 50+', 'Rosy Tone-Up Sun Cream', 'Rice Glow Sheet Mask', 'Midnight Rose Mask', 'Honey Sleeping Mask', 'Ginseng Eye Cream', 'Snail Eye Dew', 'Velvet Tone Lipstick', 'Glass Skin Cushion', 'Noir Matte Cushion', 'Jade Gua Sha', 'Rose Quartz Roller']);
delete from "Reviews" where "isDemo";
delete from "Orders" where "isDemo";
delete from "Products" where "isDemo";
-- What was typed while trying things out, and only where no product uses it.
delete from "Products" where slug = 'korean-skincare-cosmetics-in-bangladesh-korean-tone' and "brandId" in (select id from "Brands" where slug = 'dsgfdsgfgf');
delete from "Categories" c where slug = 'dsfds' and name = 'dsfds' and not exists (select 1 from "_CategoryToProduct" x where x."A" = c.id) and not exists (select 1 from "Categories" k where k."parentId" = c.id);
delete from "Ingredients" i where slug = 'zsdfgdsgg' and not exists (select 1 from "ProductIngredient" x where x."ingredientId" = i.id);
delete from "Brands" b where (id in ('cmxylyxp0000p7dr59qkx7qm9', 'cmxylyxp1000q7dr5d7ndr5wh', 'cmxylyxp3000r7dr51lv4iuoi', 'cmxylyxp4000s7dr51l4257hn', 'cmxylyxp5000t7dr56n5kk4sj') or name = 'dsgfdsgfgf') and not exists (select 1 from "Products" p where p."brandId" = b.id);
select kt_rating(id) from "Products";
create or replace function kt_save_setting(k text, v jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  perform kt_need(case when k in ('content', 'labels', 'i18n') then 'content.manage' when k in ('popup', 'alerts') then 'marketing.manage' when k = 'reviews' then 'reviews.manage' else 'settings.manage' end); if k = 'gateways' or jsonb_typeof(v) <> 'object' then perform kt_fail(400, 'Unknown setting.'); end if;
  insert into "Settings" (key, value) values (k, v) on conflict (key) do update set value = excluded.value, "updatedAt" = now(); perform kt_log('update', 'settings', k, 'Updated ' || k || ' settings');
end $$;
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
revoke all on function kt_save_setting(text, jsonb), kt_review(jsonb) from public, anon;
grant execute on function kt_save_setting(text, jsonb) to authenticated, service_role;
grant execute on function kt_review(jsonb) to anon, authenticated, service_role;
insert into "Settings" (key, value) values ('reviews', '{"guest": true}') on conflict (key) do nothing;
notify pgrst, 'reload schema';
select 'Sample content removed' as result, (select count(*) from "Products") as your_products, (select count(*) from "Products" where status = 'PUBLISHED') as shown_in_the_shop, (select count(*) from "Brands") as brands, (select count(*) from "Orders") as orders;
