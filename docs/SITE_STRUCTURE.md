# ShowMe Rentals site navigation

Refreshed against latest main 1b3470b (Vendor Circle no-code branding and logo refresh); production source originally synced in 4a5b2c6; live sitemap matches exactly, with 82 public sitemap URLs. Representative home, rates, event-decoration, vendor directory and full-service booking header, main and footer markup match. The vendor page's main differs from source due to Cloudflare email obfuscation. Pickup is an existing separately served route, not a static file in this repository; it was verified live and its link was preserved.

## Navigation structure
- Equipment, Events, Decoration, Packages, Planning, Vendors and Contact form the shared desktop menu.
- The existing mobile drawer has four clearly labeled groups: Rent & price, Plan your event, Vendor network, Booking & help.
- Footer groups equipment/pricing, events/planning and the vendor network; the actual booking and contact section and legal links are preserved.
- All existing pages and redirects remain. The sitemap lists canonical /full-service-booking rather than redirect /book, which continues functioning.

## Maintenance
Run `python3 tools/restructure_navigation.py . --verified-external-route /pickup` to check consistency (dry run), or pass `--apply` if intended. Only designate external routes already verified against the active deployment. Prefer modifying any future shared template upstream rather than repeatedly running against generated output.

## Validation before deployment
82 shared-navigation HTML documents updated, including 404, dedicated full-service booking document untouched; second navigation dry run changes zero. Main content, scripts, forms, canonical/head except CSS cache version, WhatsApp/call controls and mobile menu controls verified unchanged. Sitemap has 82 unique routes. Git diff check passes. Preview on mobile (320, 390, 768px) and desktop (1121, 1440px); verify drawer opening/closing/scrolling, header fit, footer wrapping, and all primary links. Test booking and pickup in preview with synthetic data only; do not submit actual live requests. Publish through the existing Cloudflare Pages maintainer workflow; preserve separate pickup route and all worker/database bindings.


Reapplied the navigation to the new Vendor Circle branding base; the new logo, circle CSS, app.js and main/form sections are preserved.
