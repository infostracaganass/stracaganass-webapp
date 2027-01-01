-- Additive migration. Existing orders and stock are unchanged.
begin;
create table if not exists public.shop_mail_attempts (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.shop_orders(id),
 kind text not null check(kind in ('admin','customer')),
 attempt_key text not null unique,
 provider_id text unique,
 status text not null default 'pending' check(status in ('pending','accepted','failed','delivered','bounced','complained','delivery_delayed','suppressed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 event_at timestamptz
);
create index if not exists shop_mail_attempts_order_idx on public.shop_mail_attempts(order_id,created_at desc);
alter table public.shop_mail_attempts enable row level security;
revoke all on public.shop_mail_attempts from anon,authenticated;
grant select,insert,update on public.shop_mail_attempts to service_role;
create table if not exists public.shop_mail_events (
 event_id text primary key,
 provider_id text not null,
 status text not null check(status in ('accepted','failed','delivered','bounced','complained','delivery_delayed','suppressed')),
 event_at timestamptz not null
);
create index if not exists shop_mail_events_provider_idx on public.shop_mail_events(provider_id,event_at desc);
alter table public.shop_mail_events enable row level security;
revoke all on public.shop_mail_events from anon,authenticated;
grant select,insert on public.shop_mail_events to service_role;
commit;
