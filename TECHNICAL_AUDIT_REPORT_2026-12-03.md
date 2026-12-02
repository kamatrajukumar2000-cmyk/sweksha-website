# SWEKSHA Technical Audit — 3 December 2026

## Scope and safety
- Repository: `kamatrajukumar2000-cmyk/sweksha-website`, default branch `main`.
- This report records a read-only review of the current repository and connected GA4 reporting.
- No production files, page copy, images, business sections, customer records, Supabase settings, Google tags, DNS settings, or deployment settings were changed.
- This branch adds this report only. It does not deploy the website.

## Confirmed technical findings

### 1. Google Analytics / Tag Manager coverage is incomplete
- Repository contains 46 HTML files, including admin, verification, and image-viewer utility pages that should not all be treated as public marketing pages.
- Repository code search found the GA4 measurement ID `G-BS07RECY42` and GTM container `GTM-MFFXFFRJ` only in `index.html` and `machine-service-details.html`.
- The remaining public service, troubleshooting, visual-learning, marketplace, and teacher pages do not contain either identifier in their page source.
- Consequence: GA4 page-view and acquisition reporting may omit visits to those pages, so current traffic and landing-page reports may not represent the full site.
- Recommended repair: define one canonical site-wide measurement approach, then apply it consistently to public/indexable pages only. Keep admin dashboards, Google verification pages, image viewers, and private routes excluded as appropriate.
- Do not remove either existing tag until the GTM container's published configuration is inspected. If GTM already sends GA4 page_view events, the direct gtag configuration on the two tagged pages may duplicate page views. This cannot be confirmed from repository source alone.

### 2. Conversion events exist in page code but are not configured as GA4 key events
- Homepage source emits events including `whatsapp_click`, `service_request_submit`, `voice_call_click`, `video_call_click`, and `machine_market_enquiry`.
- The connected GA4 report returned event activity, while the Key Events / Conversions metric was zero for the checked period.
- Recommended repair: verify each event's receipt and parameters in GA4 DebugView / Realtime, then mark only genuine lead outcomes (for example successful service-request submission and qualified contact actions) as key events. A form-start event must not be counted as a completed lead.
- Avoid counting both a WhatsApp click and a successful form submission as the same completed conversion without a documented attribution rule.

### 3. Existing CI checks are too narrow for a full technical SEO gate
- `.github/workflows/website-static-checks.yml` validates HTML parsing and basic sitemap XML uniqueness/local-file matching.
- It does not currently validate inline JavaScript syntax, duplicate/missing page titles, meta descriptions, canonical URLs, robots directives, public-page analytics coverage, broken internal anchors/links, or whether noindex/private pages accidentally enter the sitemap.
- Recommended repair: extend static checks incrementally with non-destructive checks and clear allowlists for admin/utility pages. Avoid a strict gate until existing exceptions have been catalogued.

### 4. Sitemap and crawl controls
- `robots.txt` allows general crawling and disallows `/teacher/admin/`; it references the HTTPS sitemap.
- Current sitemap XML parses and lists existing public URLs in the repository snapshot reviewed.
- Preserve the teacher admin disallow rule. A robots disallow is not access control; private/admin pages must continue to rely on authentication and server/database authorization.

### 5. Homepage metadata / structured data
- Homepage has a canonical URL, Open Graph/Twitter metadata, and JSON-LD describing the website, organization, and service.
- Its meta keywords field mixes core CVD/MPCVD service terms with several unrelated machinery categories. This is a content/positioning decision, so it is intentionally not changed in this technical-only pass.
- No new service claims, page copy, headings, or keyword text have been authored in this branch.

## Existing work to avoid duplicating
- Open PR #96 already proposes contextual related-guide links across nine troubleshooting pages.
- Open PR #97 and PR #93 overlap on SEO titles/descriptions for the Diamond Laser and Diamond Polishing pages. Review these together before creating another metadata change.
- The 27 November audit report records a prior sitemap repair and notes that DNS/TLS, live browser, mobile, PageSpeed, Search Console, and end-to-end admin/form checks still require verification.

## Recommended implementation order
1. Inspect the published GTM container configuration and choose either GTM-managed GA4 or direct gtag as the single page-view owner.
2. Standardize GA4 coverage across public pages; explicitly exclude admin/utility routes.
3. Validate lead events in GA4 Realtime/DebugView and configure key events only after receipt is confirmed.
4. Extend CI with page metadata, canonical, sitemap, internal-link, inline-JavaScript, and analytics-coverage checks.
5. Run live desktop/mobile smoke checks and PageSpeed/Lighthouse; document any fixes separately.
6. Reconcile overlapping SEO PRs #93 and #97 and review PR #96 independently.

## Release status
- Audit report only; no website source changes and no deployment.
- No Google tag, GA4 property setting, GTM container, Search Console setting, Supabase data, or customer record was modified.
