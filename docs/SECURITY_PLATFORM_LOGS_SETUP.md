# SWEKSHA Security Center — Supabase Platform Logs Setup

## Purpose

The Security Center can combine the private `security_events` ledger with read-only Supabase platform logs. This is how it can show API Gateway rejections and Supabase Auth failures that never reach an Edge Function handler.

## Required secret

Create a **fine-grained Supabase Management API access token** with only the `analytics_logs_read` permission for the SWEKSHA project. Do not use an organization-wide token when a project-restricted token is available.

Store it as an Edge Function secret named:

```text
SUPABASE_ACCESS_TOKEN
```

Set it in the Supabase Dashboard under the project's Edge Functions secrets. Never put the token in website JavaScript, GitHub source, SQL, a dashboard HTML file, or a chat message.

The function also uses its existing server-side Supabase URL and service credential to read the private `security_events` table. Those credentials must remain server-side.

## What the integration reads

The function calls the Supabase Management API endpoint:

```text
GET /v1/projects/{project_ref}/analytics/endpoints/logs
```

It queries a bounded 24-hour window and only requests relevant security/error events from:

- `edge_logs` — API Gateway requests rejected with HTTP 4xx/5xx
- `auth_logs` — Auth errors and failed authentication events
- `function_edge_logs` — Edge Function invocation failures
- `function_logs`, `postgres_logs`, `postgrest_logs` — server errors

The dashboard response is deliberately sanitized. It does not return raw IP addresses, user IDs, bearer tokens, passwords, full request headers, or unfiltered provider log messages.

Expected 403 responses from HEAD checks to `candidate_profiles` and `marketplace_listings` are labelled as restricted-table policy blocks, not attacks.

## Verification

After the secret is configured and the function is deployed:

1. Sign in to the SWEKSHA Admin Dashboard.
2. Open AI Security Center → Server-side Security Events.
3. Confirm that Platform logs reports **connected**.
4. Confirm that gateway-blocked requests reports **captured**.
5. Compare a short time window with Supabase Logs Explorer to validate the source and counts.

If the secret is absent, invalid, or lacks `analytics_logs_read`, the dashboard remains in ledger-only mode and clearly reports that platform logs are not connected. Do not interpret missing platform events as proof that no attack occurred.

## Cost note

This integration uses the Management API log-query endpoint rather than Log Drains. Supabase Log Drains are a separately billed add-on and are not required for this initial bounded, on-demand integration. Repeated polling should remain limited; a future continuous streaming requirement should be evaluated separately for cost and retention.
