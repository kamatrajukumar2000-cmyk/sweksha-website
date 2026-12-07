# SWEKSHA Security Audit — 7 December 2026

## Deployment status

- PR #162 merged to `main`; GitHub Pages deployment and static checks passed.
- Supabase migration `20261207034928` created the private `public.security_events` ledger.
- Edge Functions `ga4-realtime` (version 4) and `security-monitor` (version 1) are active with JWT verification enabled.
- A follow-up production migration `20261207035049` pinned five admin-only RLS policies to the verified administrator Auth UUID. The migration source is recorded in the follow-up PR.
- Security event ledger checks passed: RLS enabled and forced; `anon` and `authenticated` have no SELECT privilege; `service_role` has SELECT/INSERT.

## Platform log review — previous 24 hours

- Supabase platform logs showed 3 unauthenticated HTTP 401 requests to REST resources: two requests to the public reviews endpoint (from GB and CA geolocations) and one request to the enquiries endpoint (from ID geolocation). These requests were rejected with 401. This is consistent with unauthenticated probing or automated requests, but the evidence does not identify a person or prove malicious intent.
- 42 HTTP 403 HEAD requests to `candidate_profiles` and `marketplace_listings` came from the logged-in SWEKSHA administrator browser session. They were caused by the old dashboard trying to count intentionally restricted tables. They are expected policy denials, not evidence of an external attacker. The dashboard fix in PR #162 removed these count queries; the protections remain intact.
- The observed platform logs include provider metadata such as request IP, country/region, user agent, response status and path. These fields are available in the Supabase project logs, but are not yet streamed into the in-product Security Center.
- No successful unauthorized access was demonstrated in the reviewed 401/403 records. Do not label a source as an identified attacker based only on an IP or geolocation.

## Security monitor coverage

- The private event ledger and admin-only `security-monitor` function are live.
- The monitor currently reports events emitted by the instrumented `ga4-realtime` Edge Function only. The ledger was empty immediately after deployment because no post-deployment request had yet emitted a record.
- The dashboard refreshes the monitor every 60 seconds and explicitly discloses that gateway-blocked requests, visitor IP and visitor country are not included in this first-party ledger.
- Supabase project-level logs can show gateway/auth activity, but connecting those records to the in-product board needs a supported, securely authorized server-side log integration. Do not expose a Management API token or service-role key in browser code.

## RLS and advisor results

- Five prior auth-function initialization-plan performance warnings were addressed by changing the policies to compare `(select auth.uid())` with the verified administrator UUID.
- Post-change policy inspection confirmed the five policies are now UUID-bound and retain their original commands and roles.
- The private `security_events` table intentionally has RLS enabled with no browser policies; its only intended access path is through trusted server-side functions using `service_role`.
- Remaining security warning: Supabase Auth Leaked Password Protection is disabled. The current Supabase connector does not expose the Auth password-security toggle; enable it in the Supabase Dashboard under Authentication password security after reviewing the impact on password sign-in/update flows.
- Remaining info-level performance notices include indexes not yet used on newly created tables. Do not drop them until query patterns and production usage have been observed.

## Known findings / limitations

- The 401 events are rejected requests, not proof of a successful compromise or a named attacker.
- Geolocation is approximate and should not be treated as a person's identity or exact physical location.
- The Security Center is not a WAF and does not yet ingest all provider gateway/auth logs.
- The new server-side ledger has no events until the updated monitored function receives a post-deployment call.

## Verification

- GitHub Actions: Security Monitor checks passed; Website static checks passed; GitHub Pages deploy passed.
- Supabase project status: ACTIVE_HEALTHY.
- Migration history contains the private security ledger and admin UUID policy hardening migrations.
- SQL verification confirmed RLS enabled/forced and no SELECT access for browser roles on `security_events`.
- Post-hardening advisor scan no longer reports the five auth RLS initialization-plan warnings.
- Runtime admin dashboard confirmation is still pending a fresh administrator session/request after deployment.


## Follow-up implementation prepared — 7 December 2026

- Branch `security/server-side-event-monitoring` adds explicit function-boundary authentication monitoring.
- The proposed monitor records missing bearer credentials (401), invalid bearer credentials (401), verified non-admin users (403), unsupported methods (405), and monitoring query failures in the private ledger.
- For this function only, deployment must set `verify_jwt = false` so missing/invalid bearer requests reach the handler. The handler then verifies each supplied token using Supabase Auth `getUser` before any ledger data is returned. The private ledger remains inaccessible to browser roles.
- The dashboard adds an authentication-failure counter and accurately distinguishes function-boundary events from gateway-blocked traffic.
- Supabase gateway/platform requests rejected before function execution still require a separate provider-log integration and remain outside this function-only ledger.
- This is a review branch only; production deployment and website publication are pending approval.
