-- KOREAN TONE: reviews without signing in, with a switch in the admin under Reviews. Paste into Supabase > SQL Editor > New query and press Run. No review, order or product is changed or deleted, and it can be run again without harm.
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
select 'Ready: open Reviews in the admin' as result;
