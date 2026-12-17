-- StracAI 1.1: optional fields; existing settings and quotas remain intact.
alter table public.stracai_settings
 add column if not exists external_enabled boolean not null default false,
 add column if not exists external_show_links boolean not null default true,
 add column if not exists external_source_ids text[] not null default array['carnevali','rabadan','nebiopoli','ticino','swiss','arsi','stortason']::text[];
grant select, update on public.stracai_settings to service_role;
notify pgrst, 'reload schema';
