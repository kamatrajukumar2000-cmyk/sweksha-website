# SWEKSHA Technical Audit — 3 December 2026

## Scope and safety
- Repository: `kamatrajukumar2000-cmyk/sweksha-website`, default branch `main`.
- This report records a read-only review of the current repository, two user-exported GTM configurations, and connected GA4 reporting.
- No production files, page copy, images, business sections, customer records, Supabase settings, Google tags, DNS settings, or deployment settings were changed.
- This branch adds/updates this report only. It does not deploy the website.

## Confirmed technical findings

### 1. Google Analytics / Tag Manager coverage is incomplete
- Repository contains 46 HTML files, including admin, verification, and image-viewer utility pages that should not all be treated as public marketing pages.
- Repository code search found the GA4 measurement ID `G-BS07RECY42` and GTM container `GTM-MFFXFFRJ` only in `index.html` and `machine-service-details.html`.
- Both of those pages include a direct GA4 gtag configuration for `G-BS07RECY42` as well as the GTM container snippet.
- The remaining public service, troubleshooting, visual-learning, marketplace, and teacher pages do not contain either identifier in their page source.
- Consequence: GA4 page-view and acquisition reporting may omit visits to those pages, so current traffic and landing-page reports may not represent the full site.

### 2. Published GTM Version 3 does not match the website's direct GA4 ID
- User-exported Version 3, named `GA4 Setup`, contains one Google Tag firing on All Pages with ID `G-RR0TN11ECY`.
- The two repository pages that currently load GTM directly configure GA4 with `G-BS07RECY42`, not `G-RR0TN11ECY`.
- This is a confirmed measurement-ID mismatch between the published GTM version and the direct GA4 code in the repository.
- The published Version 3 export does not contain the new Google Ads tag or the custom service-request event trigger found in the pending workspace export.

### 3. Pending GTM workspace has a measurement-ID change and unfinished conversion setup
- User-exported Default Workspace contains a Google Analytics destination tag for `G-BS07RECY42`, a Google Tag for the same ID, and a Google Ads destination tag for `AW-18556971008`; all three are configured to fire on All Pages.
- It also contains a Custom Event trigger matching `service_request_submit`, but no event tag is connected to that trigger in the export.
- The Google Analytics destination tag has `ignoreDupeGtagConfigCalls=true`; this is not sufficient evidence by itself to certify that page views/events are deduplicated across direct gtag and GTM. Preview/Tag Assistant testing is still required.
- The Google Ads destination tag has `ignoreDupeGtagConfigCalls=false`. Its purpose and conversion actions must be verified before publication.
- The pending workspace enables automatic outbound-click, scroll, download, history, form, and video event detection.
- The pending workspace also enables automatic collection of phone, email, and address data. Review consent, privacy notice, and enhanced-conversion configuration before enabling this on a live site.
- Recommendation: do not publish the pending workspace until the measurement property, tag sequencing, consent behavior, and conversion events have been tested.

### 4. Conversion events exist in page code but are not configured as GA4 key events
- Homepage source emits events including `whatsapp_click`, `service_request_submit`, `voice_call_click`, `video_call_click`, and `machine_market_enquiry`.
- The connected GA4 report returned event activity, while the Key Events / Conversions metric was zero for the checked period.
- Recommended repair: verify each event's receipt and parameters in GA4 DebugView / Realtime, then mark only genuine lead outcomes (for example successful service-request submission and qualified contact actions) as key events. A form-start event must not be counted as a completed lead.
- Avoid counting both a WhatsApp click and a successful form submission as the same completed conversion without a documented attribution rule.

### 5. Existing CI checks are too narrow for a full technical SEO gate
- `.github/workflows/website-static-checks.yml` validates HTML parsing and basic sitemap XML uniqueness/local-file matching.
- It does not currently validate inline JavaScript syntax, duplicate/missing page titles, meta descriptions, canonical URLs, robots directives, public-page analytics coverage, broken internal anchors/links, or whether noindex/private pages accidentally enter the sitemap.
- Recommended repair: extend static checks incrementally with non-destructive checks and clear allowlists for admin/utility pages. Avoid a strict gate until existing exceptions have been catalogued.

### 6. Sitemap and crawl controls
- `robots.txt` allows general crawling and disallows `/teacher/admin/`; it references the HTTPS sitemap.
- Current sitemap XML parses and lists existing public URLs in the repository snapshot reviewed.
- Preserve the teacher admin disallow rule. A robots disallow is not access control; private/admin pages must continue to rely on authentication and server/database authorization.

### 7. Homepage metadata / structured data
- Homepage has a canonical URL, Open Graph/Twitter metadata, and JSON-LD describing the website, organization, and service.
- Its meta keywords field mixes core CVD/MPCVD service terms with several unrelated machinery categories. This is a content/positioning decision, so it is intentionally not changed in this technical-only pass.
- No new service claims, page copy, headings, or keyword text have been authored in this branch.

## Existing work to avoid duplicating
- Open PR #96 already proposes contextual related-guide links across nine troubleshooting pages.
- Open PR #97 and PR #93 overlap on SEO titles/descriptions for the Diamond Laser and Diamond Polishing pages. Review these together before creating another metadata change.
- The 27 November audit report records a prior sitemap repair and notes that DNS/TLS, live browser, mobile, PageSpeed, Search Console, and end-to-end admin/form checks still require verification.

## Recommended implementation order
1. Decide the canonical GA4 property/measurement ID. The current site source and connected GA4 reporting use `G-BS07RECY42`, while the published GTM Version 3 export uses `G-RR0TN11ECY`. Confirm ownership/property intent before any tag is replaced.
2. Use GTM Preview / Tag Assistant on homepage and service details to establish whether direct gtag and GTM both send page_view, and test the pending workspace without publishing.
3. Standardize one page-view owner (GTM or direct gtag) and apply the selected implementation consistently across public pages; explicitly exclude admin/utility routes.
4. Connect a GA4 event tag to the `service_request_submit` event only after successful-submission behavior and parameters are validated; configure key events only after receipt is confirmed.
5. Verify Google Ads conversion actions and consent/privacy behavior before publishing the Ads tag or automatic user-data collection.
6. Extend CI with page metadata, canonical, sitemap, internal-link, inline-JavaScript, and analytics-coverage checks.
7. Run live desktop/mobile smoke checks and PageSpeed/Lighthouse; document any fixes separately.
8. Reconcile overlapping SEO PRs #93 and #97 and review PR #96 independently.

## Release status
- Audit report only; no website source changes and no deployment.
- No Google tag, GA4 property setting, GTM container, Search Console setting, Supabase data, or customer record was modified.
