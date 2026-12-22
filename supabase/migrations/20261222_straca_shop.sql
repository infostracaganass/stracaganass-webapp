-- Run once in Supabase SQL editor. No existing tables are modified.
begin;
create table if not exists public.shop_stock (
 sku text primary key check(sku in ('XS','S','M','L','XL','XXL','3XL','4XL','Pins')),
 quantity integer not null check(quantity>=0)
);
insert into public.shop_stock(sku,quantity) values ('XS',1),('S',8),('M',7),('L',4),('XL',6),('XXL',4),('3XL',6),('4XL',2),('Pins',50) on conflict do nothing;
create table if not exists public.shop_orders (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique,
 created_at timestamptz not null default now(),
 customer jsonb not null,
 items jsonb not null,
 total_chf integer not null check(total_chf>=10),
 status text not null default 'new' check(status in ('new','shipped','paid','cancelled'))
);
alter table public.shop_stock enable row level security;
alter table public.shop_orders enable row level security;
revoke all on public.shop_stock, public.shop_orders from anon, authenticated;
grant select,insert,update on public.shop_stock,public.shop_orders to service_role;
create or replace function public.shop_place_order(p_request uuid,p_customer jsonb,p_items jsonb)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare k text; q integer; available integer; amount integer:=5; oid uuid; existing public.shop_orders%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into existing from public.shop_orders where request_id=p_request;
 if found then
 if existing.customer<>p_customer or existing.items<>p_items then raise exception 'REQUEST_CONFLICT'; end if;
 return jsonb_build_object('id',existing.id,'total',existing.total_chf);
 end if;
 if jsonb_typeof(p_items)<>'object' or p_items='{}'::jsonb then raise exception 'INVALID_ITEMS'; end if;
 for k in select jsonb_object_keys(p_items) order by 1 loop
 if k not in ('XS','S','M','L','XL','XXL','3XL','4XL','Pins') or (p_items->>k) !~ '^[1-9][0-9]?$' then raise exception 'INVALID_ITEMS'; end if;
 q:=(p_items->>k)::integer;
 select quantity into available from public.shop_stock where sku=k for update;
 if not found or available<q then raise exception 'OUT_OF_STOCK'; end if;
 update public.shop_stock set quantity=quantity-q where sku=k;
 amount:=amount+q*case when k='Pins' then 5 else 20 end;
 end loop;
 insert into public.shop_orders(request_id,customer,items,total_chf) values(p_request,p_customer,p_items,amount) returning id into oid;
 return jsonb_build_object('id',oid,'total',amount);
end $$;
revoke all on function public.shop_place_order(uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.shop_place_order(uuid,jsonb,jsonb) to service_role;
commit;
