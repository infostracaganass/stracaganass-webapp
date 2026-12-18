alter table public.stracai_settings add column if not exists ai_model text not null default 'gemma' check (ai_model in ('gemma','apertus'));
grant select, update on public.stracai_settings to service_role;
notify pgrst, 'reload schema';
