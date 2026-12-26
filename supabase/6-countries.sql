-- KOREAN TONE: visitors by country in the admin. Paste into Supabase > SQL Editor > New query and press Run. It only adds a way to read, nothing is changed or deleted.
create or replace function kt_countries(days int, cc text default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare since timestamptz;
begin
  perform kt_need('dashboard.view'); days := greatest(1, least(365, days)); since := ((now() at time zone 'Asia/Dhaka')::date - (days - 1))::timestamp at time zone 'Asia/Dhaka';
  return jsonb_build_object(
    'rows', (with w as (select visitor, count(*) n, max(at) last from "PageViews" where at >= since and path <> '/qr' group by visitor)
      select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select coalesce(v.country, '') as code, count(*)::int people, sum(w.n)::int views, (count(*) filter (where v.views <= 1))::int single, max(w.last) as last from w join "Visitors" v on v.id = w.visitor group by 1 order by 2 desc, 3 desc, 1) z),
    'people', case when cc is null then null else (select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (select v.id, v."seenAt", v."firstAt", v.views, v.agent, v.country, v.source, v."seenAt" > now() - interval '50 seconds' as online, u.name, u.id as customer, (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select path, title, at from "PageViews" where visitor = v.id order by at desc limit 15) q) as trail from "Visitors" v left join "Users" u on u.id = v."userId" where coalesce(v.country, '') = upper(cc) and exists (select 1 from "PageViews" p where p.visitor = v.id and p.at >= since and p.path <> '/qr') order by v."seenAt" desc limit 100) z) end);
end $$;
revoke all on function kt_countries(int, text) from public, anon;
grant execute on function kt_countries(int, text) to authenticated, service_role;
notify pgrst, 'reload schema';
select 'Ready: open Visitors in the admin' as result;
