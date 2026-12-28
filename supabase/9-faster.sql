-- KOREAN TONE: every page opens with less to load. Paste into Supabase > SQL Editor > New query and press Run. Nothing is changed or deleted, and it can be run again without harm.
create or replace function kt_boot() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('country', kt_country(), 'ip', kt_ip(), 'push', exists (select 1 from "Secret" where key = 'vapid'),
    'home', (select coalesce(jsonb_agg(to_jsonb(h) order by h.sort), '[]') from (select id, type, label, content, sort from "HomepageSections" where enabled) h),
    'banners', (select coalesce(jsonb_agg(to_jsonb(b) order by b.sort), '[]') from "Banners" b where active),
    'zones', (select coalesce(jsonb_agg(to_jsonb(z) order by z.sort), '[]') from "ShippingZone" z where active),
    'settings', (select coalesce(jsonb_object_agg(key, case when key = 'site' then value - 'orderEmail' else value end), '{}') from "Settings" where key <> 'gateways'),
    'categories', (select coalesce(jsonb_agg(to_jsonb(c) order by c.sort, c.name), '[]') from (select id, kind, name, slug, description, image, sort, "parentId", featured, "seoTitle", "seoDescription", guide, faq from "Categories" where active) c),
    'brands', (select coalesce(jsonb_agg(to_jsonb(b) order by b.name), '[]') from (select id, name, slug from "Brands" where active) b)) $$;
notify pgrst, 'reload schema';
select 'Ready: pages load less now' as result, pg_size_pretty(length(kt_boot()::text)::bigint) as first_answer;
