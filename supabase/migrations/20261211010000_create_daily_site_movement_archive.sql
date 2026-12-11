-- SWEKSHA: private daily first-party movement archive.
-- Keeps a compact daily rollup for 400 days; never deletes raw visitor events or enquiries.
create table if not exists public.daily_site_movement_rollups (
  report_date date primary key,
  timezone text not null default 'Asia/Kolkata',
  unique_sessions bigint not null default 0,
  page_views bigint not null default 0,
  total_actions bigint not null default 0,
  contact_actions bigint not null default 0,
  top_pages jsonb not null default '[]'::jsonb,
  traffic_sources jsonb not null default '[]'::jsonb,
  devices jsonb not null default '[]'::jsonb,
  event_breakdown jsonb not null default '[]'::jsonb,
  generated_at timestamptz not null default now()
);

alter table public.daily_site_movement_rollups enable row level security;
revoke all on public.daily_site_movement_rollups from public, anon, authenticated;
grant select on public.daily_site_movement_rollups to authenticated;
drop policy if exists "SWEKSHA admin reads daily movement rollups" on public.daily_site_movement_rollups;
create policy "SWEKSHA admin reads daily movement rollups"
on public.daily_site_movement_rollups for select to authenticated
using ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);

create or replace function public.capture_sweksha_daily_movement(p_report_date date default ((now() at time zone 'Asia/Kolkata')::date - 1))
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.daily_site_movement_rollups (
    report_date, timezone, unique_sessions, page_views, total_actions, contact_actions,
    top_pages, traffic_sources, devices, event_breakdown, generated_at
  )
  select
    p_report_date,
    'Asia/Kolkata',
    count(distinct session_id),
    count(*) filter (where event_type = 'page_view'),
    count(*),
    count(*) filter (where event_type = 'share_click' and coalesce(method,'') like 'contact_button_%'),
    coalesce((select jsonb_agg(jsonb_build_object('page_path',q.page_path,'views',q.views) order by q.views desc)
      from (select page_path,count(*) as views from public.site_activity_events
        where (created_at at time zone 'Asia/Kolkata')::date = p_report_date and event_type='page_view'
        group by page_path order by count(*) desc limit 10) q),'[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('source',q.source,'events',q.events) order by q.events desc)
      from (select coalesce(nullif(campaign_source,''),nullif(referrer_host,''),nullif(source,''),'Direct / not set') as source,
        count(*) as events from public.site_activity_events
        where (created_at at time zone 'Asia/Kolkata')::date = p_report_date
        group by 1 order by count(*) desc limit 10) q),'[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('device',q.device_type,'sessions',q.sessions) order by q.sessions desc)
      from (select coalesce(device_type,'unknown') as device_type,count(distinct session_id) as sessions
        from public.site_activity_events where (created_at at time zone 'Asia/Kolkata')::date = p_report_date
        group by 1 order by count(distinct session_id) desc) q),'[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('event',q.event_type,'count',q.events) order by q.events desc)
      from (select event_type,count(*) as events from public.site_activity_events
        where (created_at at time zone 'Asia/Kolkata')::date = p_report_date
        group by event_type order by count(*) desc) q),'[]'::jsonb),
    now()
  from public.site_activity_events
  where (created_at at time zone 'Asia/Kolkata')::date = p_report_date
  on conflict (report_date) do update set
    unique_sessions=excluded.unique_sessions, page_views=excluded.page_views,
    total_actions=excluded.total_actions, contact_actions=excluded.contact_actions,
    top_pages=excluded.top_pages, traffic_sources=excluded.traffic_sources,
    devices=excluded.devices, event_breakdown=excluded.event_breakdown,
    generated_at=excluded.generated_at;
end;
$$;

revoke all on function public.capture_sweksha_daily_movement(date) from public, anon, authenticated;

-- Backfill the last 30 completed India-time days from already-recorded first-party events.
do $$
declare d date; today_ist date := (now() at time zone 'Asia/Kolkata')::date;
begin
  for d in select generate_series(today_ist - 30, today_ist - 1, interval '1 day')::date loop
    perform public.capture_sweksha_daily_movement(d);
  end loop;
end $$;

-- Daily run at 00:15 IST (18:45 UTC): archive the previous complete India-time day.
create extension if not exists pg_cron;
do $$
begin
  if not exists (select 1 from cron.job where jobname='sweksha-daily-movement-archive') then
    perform cron.schedule('sweksha-daily-movement-archive','45 18 * * *',
      $job$select public.capture_sweksha_daily_movement();$job$);
  end if;
end $$;

-- Compact archive retention: keep 400 days. Raw site_activity_events and customer enquiries are untouched.
delete from public.daily_site_movement_rollups
where report_date < ((now() at time zone 'Asia/Kolkata')::date - 400);
