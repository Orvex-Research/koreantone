-- KOREAN TONE: lets the admin clear notifications. Paste into Supabase > SQL Editor > New query and press Run. Orders are not touched.
create or replace function kt_live() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform kt_need(''); perform kt_expire();
  return jsonb_build_object('unread', (select count(*) from "Notifications" where "readAt" is null), 'pending', case when kt_can('orders.view') then (select count(*) from "Orders" where status = 'PENDING') else 0 end,
    'last', case when kt_can('orders.view') then (select to_jsonb(x) from (select id, title, body, href, "createdAt" as at from "Notifications" where type = 'ORDER' order by "createdAt" desc limit 1) x) end);
end $$;
create or replace function kt_clear(nid text default null, seen boolean default false) returns int language plpgsql security definer set search_path = public as $$
declare n int; begin perform kt_need('orders.manage'); delete from "Notifications" where (nid is null or id = nid) and (not seen or "readAt" is not null); get diagnostics n = row_count; return n; end $$;
revoke all on function kt_clear(text, boolean) from public, anon;
grant execute on function kt_clear(text, boolean) to authenticated, service_role;
notify pgrst, 'reload schema';
select 'Ready: notifications can be cleared from the admin' as result;
