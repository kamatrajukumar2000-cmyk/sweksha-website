-- Private SWEKSHA Market R&D research library.
-- Only the authorised administrator email can read or modify these records.
create table if not exists public.market_rnd_research (
 id uuid primary key default gen_random_uuid(),
 title text not null check (length(btrim(title)) between 3 and 240),
 category text not null default 'market' check (category in ('market','technology','machine_maintenance','factory_pain_point','competitor','customer_lead','jobs','regulation','keyword','strategy')),
 region text not null default 'India',
 summary text not null default '',
 findings text not null default '',
 sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
 confidence text not null default 'medium' check (confidence in ('high','medium','low','unverified')),
 status text not null default 'new' check (status in ('new','reviewed','actionable','watchlist','archived')),
 priority text not null default 'medium' check (priority in ('high','medium','low')),
 next_action text not null default '',
 tags text[] not null default '{}',
 research_date date not null default current_date,
 created_by text not null default 'SWEKSHA R&D',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists market_rnd_research_date_idx on public.market_rnd_research (research_date desc);
create index if not exists market_rnd_research_category_status_idx on public.market_rnd_research (category,status);
alter table public.market_rnd_research enable row level security;
revoke all on public.market_rnd_research from anon;
grant select, insert, update, delete on public.market_rnd_research to authenticated;
drop policy if exists "SWEKSHA admin only private R&D research" on public.market_rnd_research;
create policy "SWEKSHA admin only private R&D research"
on public.market_rnd_research for all to authenticated
using (lower(coalesce((select auth.jwt()->>'email'),'')) = 'kamatrajukumar2000@gmail.com')
with check (lower(coalesce((select auth.jwt()->>'email'),'')) = 'kamatrajukumar2000@gmail.com');
