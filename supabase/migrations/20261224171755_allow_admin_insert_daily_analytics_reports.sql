-- Allow only the verified SWEKSHA administrator to save private daily GA4 report snapshots.
-- SELECT remains restricted by the existing administrator-only policy.

grant insert on table public.daily_analytics_reports to authenticated;

drop policy if exists "SWEKSHA admin can insert daily analytics reports" on public.daily_analytics_reports;
create policy "SWEKSHA admin can insert daily analytics reports"
on public.daily_analytics_reports
for insert to authenticated
with check ((select auth.uid()) = 'bbe8d756-2a26-49a9-9733-40537d6c2b45'::uuid);
