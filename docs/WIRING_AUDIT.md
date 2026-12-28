# Site wiring audit

This audit validates actual destinations, not just the appearance of the buttons. The public Pages repository and the private Worker are released separately. Never put private invite URLs, email transport configuration or Worker source into this repository.

## Static website checks

- 103 HTML documents (including all 20 share-preview pages and the error page), 82 canonical sitemap URLs, 31 retained aliases, more than 8,000 internal href occurrences, 812 distinct path/query/fragment combinations, 697 fragments and 56 asset paths passed the offline route checker. 321 accessibility references passed; package links and share redirects preserve the exact package. All original visual assets remain.
- Direct the booking buttons to `/full-service-booking`; the legacy `/book` alias continues to redirect. Package costs and base 50% deposit match all 20 package options.
- Vendor registration opens the correct member access anchor. A missing/invalid private invitation response is not substituted with a public group link. Directory opt-in and human review remain separate from joining. The directory distinguishes confirmed zero listings from a failed response. Member resources reject redirects/full-page HTML/partial responses; recovery offers retry or re-unlock.
- Public contact form, linked response sheet, and owner email-notification configuration are separate from Worker. Receipt emails from Google Forms are not enabled because native email collection is off; an on-screen acknowledgement states the request is received, not confirmed. Don't add a duplicate email field or change consent just to send a receipt.
- Preview-origin analytics is disabled and starting a calculator only counts on user interaction. Failed analytics never blocks a customer path.

## Repeatable tests

Run `python tools/check_site_routes.py` (requires lxml), `node tools/test_conversion_events.mjs` and `node tools/test_site_wiring.mjs`. Syntax-check inline JavaScript and JSON-LD on changed pages. Browser QA: navigate from packages to exact preselected booking. Open vendor directory, resource anchor, public Google Form, and one /share URL; do not submit forms or send test mail to actual recipients. On Pages preview, production-only /pickup and its APIs are expected not to exist. Verify these on the live domain after deployment, and test private Worker handlers using synthetic fixtures offline.

## Limitations

Public contact Google Form and Worker use different submission systems. Mocked Worker mail calls verify expected recipient role, template and sequence; they do not prove downstream inbox delivery. Manual deposit confirmation and directory approval are separate from initial registration/request; don't show a paid/confirmed label for a pending request. Do not create synthetic production bookings, listings, email records, or analytics.
