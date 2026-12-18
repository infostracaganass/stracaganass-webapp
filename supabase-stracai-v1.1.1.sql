-- StracAI 1.1.1: additive migration, existing settings unchanged.
alter table public.stracai_settings
 add column if not exists stracapedia_enabled boolean not null default false;
grant select, update on public.stracai_settings to service_role;
notify pgrst, 'reload schema';
