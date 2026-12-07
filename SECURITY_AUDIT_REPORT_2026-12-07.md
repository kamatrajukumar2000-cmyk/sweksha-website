# SWEKSHA Security Audit — 7 December 2026

## Scope
Read-only review of the production Supabase project `sweksha-cvd-service` and the current GitHub Pages admin dashboard. No production SQL, Supabase settings, credentials, or deployment were changed.

## Verified findings

1. **Two legacy tables are intentionally closed to browser roles.**
   - `public.candidate_profiles` and `public.marketplace_listings` both have RLS enabled.
   - Their policies explicitly deny all browser access to `anon` and `authenticated`.
   - Table SELECT grants are absent for those roles.
   - The dashboard previously issued count-only HEAD requests to both tables, producing 21 HTTP 403 responses per table (42 total) and PostgreSQL `42501` permission errors in the observed 24-hour window.
   - Repair in this branch: the dashboard no longer queries those two protected legacy tables. Their counters display **Restricted**. The protective RLS policies are preserved; no permissions are widened.

2. **Security monitoring coverage is limited by the hosting architecture.**
   - The existing browser-side watcher sees only events recorded by `site_activity_events`.
   - It cannot see requests blocked before the page tracker loads, GitHub Pages origin request logs, or all Supabase gateway traffic.
   - It does not capture visitor IP addresses or reliable attacker identity, and cannot confirm whether a request was blocked.
   - Repair in this branch: add an explainable, rule-based security briefing to the admin panel. It reports the scanned event count, flagged sessions, suspicious-path signals, review priority, and next-step guidance. It explicitly labels IP/identity and verified blocked-attack counts as unavailable rather than inventing them.

3. **Supabase security advisor warning.**
   - Leaked Password Protection is disabled. Enable it in Supabase Auth password security settings after reviewing the impact on sign-in/password updates.

4. **RLS performance advisories.**
   - Five policies use auth functions in a way that may re-evaluate per row. This is a performance warning, not evidence of an intrusion. Policy changes should be reviewed and tested separately.

5. **Other isolated database query errors.**
   - The 24-hour PostgreSQL error sample includes one unsupported `jsonb_object_length(jsonb)` call and several one-off missing-column / missing-relation queries. These need to be traced to their originating dashboard or maintenance query before changing schema.

6. **Unauthenticated requests.**
   - Three isolated HTTP 401 requests were observed against unrelated public API resources from outside India. No successful access is demonstrated by these responses. They are not enough to identify an attacker or establish malicious intent.

## Branch changes
- Added an administrator-only **AI Security Board · Automated rule-based triage** inside the existing Security Watch panel.
- Added an anchor link to the Security Center from the admin dashboard navigation.
- Added explicit unavailable states for attacker IP/identity and confirmed blocked-attack counts.
- Removed browser-side count requests to the two intentionally restricted legacy tables.
- Preserved the existing admin login, enquiry records, marketplace policies, candidate privacy policies, and other dashboard sections.

## Server-side monitoring implementation (source branch only)

- Added `public.security_events` migration source. The table enables and forces RLS, revokes all browser-role privileges, and grants only SELECT/INSERT to `service_role`.
- Instrumented the existing `ga4-realtime` Edge Function to record server-side outcomes: GA4 success, missing/invalid configuration, authenticated non-admin denial, unsupported method, and fetch errors.
- Added the authenticated `security-monitor` Edge Function. It verifies the signed-in administrator and returns only the latest 100 server audit events from the previous 24 hours.
- Connected the admin Security Center to that function with a 60-second refresh, summary counters, and an event table.
- Added explicit coverage labels: this first integration monitors the instrumented GA4 Edge Function only. It does not claim to monitor all website requests, Supabase gateway rejections, or blocked requests.
- No visitor IP address or visitor country is collected. `edge_region`, when populated by the runtime, describes the server execution region, not the visitor's location.
- Added `supabase/config.toml` settings keeping JWT verification enabled for both Edge Functions.

## Production deployment boundary

The migration and function source are in the review branch only. The database migration has **not** been applied and neither Edge Function has been deployed. This preserves the production environment until the owner approves the PR and deployment.

Supabase project-level gateway/auth logs remain available through the Supabase Logs interface and the connected project log query. To surface those logs, including gateway-blocked requests and any trustworthy client IP/country fields, the next integration needs a supported provider log drain or a separately authorized platform-logs integration. No personal access token or broad management credential has been added to Edge Function secrets.

## Verification still required
- Review the pull request and run the repository's configured checks.
- Sign in as the authorised administrator and confirm the two counters show **Restricted** without generating new 403 requests.
- Confirm the new board updates from the first-party event feed and displays its limitations.
- If IP-level source attribution and blocked-request confirmation are required, integrate a supported server-side security-log source (for example, provider-side gateway/WAF logs) through a separately secured backend. Do not expose management tokens or service-role keys in the browser.
- Review and enable Leaked Password Protection in Supabase Auth settings.
- Do not merge or deploy until the owner approves.

## Status
This is a proposed source-code repair on a separate Git branch. Production website and production database remain unchanged.
