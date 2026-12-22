begin;
create or replace function public.shop_cancel_order(p_id uuid)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare o public.shop_orders%rowtype; k text; q integer;
begin
 select * into o from public.shop_orders where id=p_id for update;
 if not found then raise exception 'ORDER_NOT_FOUND'; end if;
 if o.status='cancelled' then return jsonb_build_object('ok',true,'already_cancelled',true); end if;
 if o.status<>'new' then raise exception 'ORDER_NOT_NEW'; end if;
 for k in select jsonb_object_keys(o.items) order by 1 loop
   q:=(o.items->>k)::integer;
   update public.shop_stock set quantity=quantity+q where sku=k;
   if not found then raise exception 'STOCK_NOT_FOUND'; end if;
 end loop;
 update public.shop_orders set status='cancelled' where id=p_id;
 return jsonb_build_object('ok',true,'already_cancelled',false);
end $$;
revoke all on function public.shop_cancel_order(uuid) from public,anon,authenticated;
grant execute on function public.shop_cancel_order(uuid) to service_role;
commit;
