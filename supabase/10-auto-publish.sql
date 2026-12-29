-- KOREAN TONE: after a change in the admin the site is made again by itself. Paste into Supabase > SQL Editor > New query and press Run. No product or order is touched, and it can be run again without harm.
-- It starts working once the GitHub key is saved, see the message this file came with.
create extension if not exists pg_net;
create extension if not exists pg_cron;
-- One line that remembers whether something changed since the site was last made.
create table if not exists "Publish" (id int primary key default 1 check (id = 1), since timestamptz, latest timestamptz, "sentAt" timestamptz, request bigint, told boolean not null default false);
alter table "Publish" enable row level security; revoke all on "Publish" from anon, authenticated;
insert into "Publish" (id, since, latest) values (1, now(), now()) on conflict (id) do nothing;
create or replace function kt_changed() returns trigger language plpgsql security definer set search_path = public as $$
begin update "Publish" set since = coalesce(since, now()), latest = now() where id = 1; return null; exception when others then return null; end $$;
do $$ declare t text; begin foreach t in array array['Products', 'ProductImages', 'ProductVariants', 'Categories', 'Brands', 'BlogPosts', 'Settings', 'HomepageSections'] loop
  execute format('drop trigger if exists kt_site on %I', t); execute format('create trigger kt_site after insert or update or delete on %I for each statement execute function kt_changed()', t); end loop; end $$;
-- Runs every two minutes. Waits until two minutes passed without a change, or ten at most, and starts the site at most every ten minutes.
create or replace function kt_publish() returns text language plpgsql security definer set search_path = public as $$
declare p "Publish"; s jsonb; code int; begin
  select value::jsonb into s from "Secret" where key = 'github'; if coalesce(s ->> 'token', '') = '' then return 'no token'; end if;
  select * into p from "Publish" where id = 1 for update skip locked; if p.id is null then return 'busy'; end if;
  if p.request is not null then
    select status_code into code from net._http_response where id = p.request;
    if code between 200 and 299 then update "Publish" set request = null, told = false where id = 1;
    elsif code is not null or p."sentAt" < now() - interval '5 minutes' then
      if not p.told then perform kt_note('SITE', 'New products are not shared by themselves', 'GitHub did not accept the key' || coalesce(' (' || code || ')', '') || '. Make a new one and save it in Supabase as before. The shop itself works.', '/admin/products'); end if;
      update "Publish" set request = null, told = true, since = coalesce(since, now()), latest = coalesce(latest, now()) where id = 1; return 'refused ' || coalesce(code::text, 'no answer');
    else return 'waiting'; end if;
  end if;
  if p.since is null then return 'nothing new'; end if;
  if p.latest > now() - interval '2 minutes' and p.since > now() - interval '10 minutes' then return 'still changing'; end if;
  if p."sentAt" > now() - (case when p.told then interval '6 hours' else interval '10 minutes' end) then return 'too soon'; end if;
  update "Publish" set since = null, latest = null, "sentAt" = now(), request = net.http_post(
    url := coalesce(s ->> 'url', 'https://api.github.com') || '/repos/' || (s ->> 'repo') || '/actions/workflows/deploy.yml/dispatches', body := '{"ref": "main"}'::jsonb,
    headers := jsonb_build_object('Authorization', 'Bearer ' || (s ->> 'token'), 'Accept', 'application/vnd.github+json', 'Content-Type', 'application/json', 'User-Agent', 'shop-site'), timeout_milliseconds := 15000) where id = 1;
  return 'sent';
end $$;
revoke all on function kt_changed(), kt_publish() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'kt-publish';
select cron.schedule('kt-publish', '*/2 * * * *', 'select public.kt_publish()');
select 'Ready. Now save the GitHub key' as result;
