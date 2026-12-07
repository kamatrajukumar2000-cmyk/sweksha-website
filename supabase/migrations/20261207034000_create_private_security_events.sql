-- Server-side security event ledger for SWEKSHA-owned Edge Functions.
-- This table is deliberately not readable or writable by browser roles.
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  component text not null check (length(component) between 1 and 80),
  event_type text not null check (length(event_type) between 1 and 100),
  request_method text check (request_method is null or length(request_method) <= 12),
  request_path text check (request_path is null or length(request_path) <= 300),
  http_status smallint check (http_status is null or http_status between 100 and 599),
  outcome text not null check (outcome in ('success','degraded','denied','error')),
  details text check (details is null or length(details) <= 500),
  actor_type text check (actor_type is null or length(actor_type) <= 40),
  edge_region text check (edge_region is null or length(edge_region) <= 40),
  request_id text check (request_id is null or length(request_id) <= 120)
);

create index if not exists security_events_created_at_idx
  on public.security_events (created_at desc);
create index if not exists security_events_outcome_created_at_idx
  on public.security_events (outcome, created_at desc);
create index if not exists security_events_component_created_at_idx
  on public.security_events (component, created_at desc);

alter table public.security_events enable row level security;
alter table public.security_events force row level security;

revoke all on table public.security_events from public, anon, authenticated;
grant select, insert on table public.security_events to service_role;
grant usage, select on sequence public.security_events_id_seq to service_role;

comment on table public.security_events is
  'Private server-side security event ledger. Browser roles have no privileges; only trusted Edge Functions using server credentials may read/write.';
