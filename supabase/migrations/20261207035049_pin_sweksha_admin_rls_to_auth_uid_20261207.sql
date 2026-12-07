-- Pin SWEKSHA admin-only RLS policies to the immutable Auth user UUID.
-- This avoids email/JWT text comparisons and prevents authorization based on mutable user metadata.

drop policy if exists "SWEKSHA admin only private core profiles" on public.core_team_private_profiles;
create policy "SWEKSHA admin only private core profiles"
on public.core_team_private_profiles
for all to authenticated
using ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid)
with check ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);

drop policy if exists "SWEKSHA admin can read daily analytics reports" on public.daily_analytics_reports;
create policy "SWEKSHA admin can read daily analytics reports"
on public.daily_analytics_reports
for select to authenticated
using ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);

drop policy if exists "SWEKSHA admin only private R&D research" on public.market_rnd_research;
create policy "SWEKSHA admin only private R&D research"
on public.market_rnd_research
for all to authenticated
using ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid)
with check ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);

drop policy if exists "SWEKSHA admin only media outreach" on public.media_outreach;
create policy "SWEKSHA admin only media outreach"
on public.media_outreach
for all to authenticated
using ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid)
with check ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);

drop policy if exists "SWEKSHA admin can read site activity" on public.site_activity_events;
create policy "SWEKSHA admin can read site activity"
on public.site_activity_events
for select to authenticated
using ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);
