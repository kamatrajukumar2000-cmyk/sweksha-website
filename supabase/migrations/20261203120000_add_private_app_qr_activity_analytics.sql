-- SWEKSHA first-party app, install, QR and share activity.
-- Visitor rows contain coarse device/browser/source metadata only; no names, raw IPs or contact details.
create table if not exists public.site_activity_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in (
    'page_view','app_view','app_install_cta','app_install_prompt',
    'app_installed','qr_scan','qr_card_view','share_click','share_complete',
    'qr_card_share'
  )),
  session_id uuid not null,
  page_path text not null default '/' check (length(page_path) between 1 and 300),
  source text check (source is null or length(source) <= 100),
  method text check (method is null or length(method) <= 40),
  outcome text check (outcome is null or length(outcome) <= 40),
  device_type text check (device_type is null or device_type in ('mobile','tablet','desktop','unknown')),
  browser_name text check (browser_name is null or length(browser_name) <= 40),
  os_name text check (os_name is null or length(os_name) <= 40),
  referrer_host text check (referrer_host is null or length(referrer_host) <= 120),
  campaign_source text check (campaign_source is null or length(campaign_source) <= 100),
  campaign_medium text check (campaign_medium is null or length(campaign_medium) <= 100),
  campaign_name text check (campaign_name is null or length(campaign_name) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists site_activity_events_created_at_idx on public.site_activity_events (created_at desc);
create index if not exists site_activity_events_type_created_idx on public.site_activity_events (event_type, created_at desc);
create index if not exists site_activity_events_session_idx on public.site_activity_events (session_id, created_at desc);
alter table public.site_activity_events enable row level security;
revoke all on public.site_activity_events from public, anon, authenticated;
grant insert on public.site_activity_events to anon, authenticated;
grant select on public.site_activity_events to authenticated;
create policy "Public can record limited site activity"
  on public.site_activity_events for insert to anon, authenticated
  with check (
    session_id is not null and length(page_path) between 1 and 300
    and event_type in ('page_view','app_view','app_install_cta','app_install_prompt','app_installed','qr_scan','qr_card_view','share_click','share_complete','qr_card_share')
  );
create policy "SWEKSHA admin can read site activity"
  on public.site_activity_events for select to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'kamatrajukumar2000@gmail.com');
