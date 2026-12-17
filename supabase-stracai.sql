-- StracAI: run once in Supabase SQL Editor. No chat transcripts are stored.
create table if not exists public.stracai_settings (
 id integer primary key check(id=1), enabled boolean not null default false,
 web_enabled boolean not null default false, welcome text not null default 'Uè! Sono la StracAI. Cosa vuoi sapere della Straca?',
 knowledge text not null default '', daily_limit integer not null default 100 check(daily_limit between 1 and 100),
 visitor_limit integer not null default 10 check(visitor_limit between 1 and 10)
);
insert into public.stracai_settings(id) values(1) on conflict do nothing;
create table if not exists public.stracai_usage (
 day date not null, visitor text not null, attempts integer not null default 0, primary key(day,visitor)
);
alter table public.stracai_settings enable row level security;
alter table public.stracai_usage enable row level security;
revoke all on public.stracai_settings,public.stracai_usage from anon,authenticated;
create or replace function public.stracai_reserve(p_visitor text) returns text
language plpgsql security definer set search_path = public,pg_temp as $$
declare d date := (now() at time zone 'UTC')::date; cfg public.stracai_settings%rowtype; n integer; v integer;
begin
 perform pg_advisory_xact_lock(78102317);
 select * into cfg from public.stracai_settings where id=1;
 if not found or not cfg.enabled then return 'disabled'; end if;
 delete from public.stracai_usage where day < d-1;
 select coalesce(sum(attempts),0) into n from public.stracai_usage where day=d;
 select coalesce(max(attempts),0) into v from public.stracai_usage where day=d and visitor=p_visitor;
 if n>=cfg.daily_limit then return 'daily'; end if;
 if v>=cfg.visitor_limit then return 'visitor'; end if;
 insert into public.stracai_usage(day,visitor,attempts) values(d,p_visitor,1)
 on conflict(day,visitor) do update set attempts=stracai_usage.attempts+1;
 return 'ok';
end; $$;
revoke all on function public.stracai_reserve(text) from public,anon,authenticated;
grant execute on function public.stracai_reserve(text) to service_role;
