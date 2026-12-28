# ShowMe Rentals: navigation and page hierarchy
Dec 27, 2026 (Central). Implementation prepared for the current Cloudflare Pages source, not the older GitHub main.

## Evidence
- The public sitemap contained 82 URLs; all returned HTTP 200. Also fetched the dedicated pickup form (not in sitemap).
- The shared navigation differs across five variants; 72 pages had the old 8-link desktop menu. The 81 shared footers repeat the Packages and LED screen links; vendor directory/resources appear in only four footer variants. Existing broad event, equipment, decoration, planning and vendor hubs already exist and should be directly discoverable.
- Some closely related pages (e.g., /event-lighting-accra vs /event-lighting-rental-accra; /wedding-lighting-accra vs /wedding-lighting-rental-accra) have nearly identical search intent. Review their distinct value and search data before any canonical/redirect decision. Do not delete or change URLs in this release.
- The repository is behind production; PR #1's own notes confirm this. Never redeploy the archived checkout, this patch alone, or copied public HTML.

## Implemented hierarchy
Desktop: Equipment | Events | Decoration | Packages | Planning | Vendors | Contact, plus existing availability and pickup actions.

Equipment: existing gear catalogue and rig builder, equipment rental hub, rates, packages, individual equipment pages. Events: event rental hub leading to weddings, concerts/stages, church programs, birthdays, corporate events and other occasions; decoration has its own hub with service-specific pages. Planning: planning hub, guides, calculator and Ghana-specific educational resources. Vendors: Vendor Circle, resources and directory. Existing booking and pickup flows stay separate.

Mobile: same primary destinations, plus explicit rates, rig builder, catalogue, guides, calculator, vendor resources and directory, FAQ, booking/partner information and contact. Footer: coherent equipment/pricing, events/planning, vendor network and existing booking/legal links, without repeating packages or LED screens. All existing page slugs and canonicals retained.

## Apply to the *complete current source*
1. Sync the current authoritative Cloudflare Pages project to its source repository without dropping assets, deployment settings, worker, D1 bindings or forms. Do not merge/deploy this draft to main as a replacement website.
2. Run `python3 tools/restructure_navigation.py PATH_TO_COMPLETE_HTML_ROOT` (dry-run). It refuses missing target pages and absent root anchors or unexpected template changes.
3. Run with `--apply` on a working branch, review diff and confirm a second dry-run changes zero pages. Prefer implementing the shared nav/footer lists in the actual template generator if one exists so future pages inherit the hierarchy.
4. Preview at 320/390/768/1121/1440 px: ensure header and CTA fit, mobile dialog opens/closes via Escape and link selection and scrolls, all links work, no horizontal overflow, correct current-page indicator. Exercise rig builder and both booking modes with fictional input in nonproduction; do not submit real or live test bookings.
5. Check full source build and 200 self-canonicals; deploy via the current maintainer's approved workflow only, preserving the existing production source. Verify live site and monitor Search Console.

## Test result
Applied to a local copy of all 82 sitemap HTML pages plus pickup: 81 shared-navigation pages changed; 2 dedicated forms untouched. The second run changed zero pages. Head/meta/canonical, main content, script blocks, form markup, WhatsApp and call anchors, and dialog control counts remained identical across all 83. These are structural tests, not a deployed or browser-visual verification.
