# QA · ShowMe Event Light Rentals site

Run 2026-12-11. Served locally with `python3 -m http.server 8765`, shot with Playwright Chromium (`tools/qa.mjs`, run through `build-lock.sh`). Mobile shots use deviceScaleFactor 2. Every page was scrolled top to bottom before the full-page shot so all scroll reveals fired. Shots are in `shots/`.

| Page | Size | Motion | Shots | overflowX | Console errors | Tap targets < 44px | Verdict |
|---|---|---|---|---|---|---|---|
| index.html | desktop 1440×900 | normal | hero, full, scrolled | 0 | 0 | 0 | PASS |
| index.html | desktop 1440×900 | reduced | hero, full | 0 | 0 | 0 | PASS: nothing animates, all content visible |
| index.html | mobile 390×844 | normal | hero, full, scrolled | 0 | 0 | 0 | PASS |
| index.html | mobile 390×844 | reduced | hero, full | 0 | 0 | 0 | PASS: nothing animates, all content visible |
| 404.html | desktop 1440×900 | normal | hero, full | 0 | 0 | 0 | PASS |
| 404.html | mobile 390×844 | normal | hero, full | 0 | 0 | 0 | PASS |

Other checks:
- **Motion audit** `python3 ~/workspace/custom-skills/motionsite/scripts/check_motion.py .` gives **0 FAIL, 0 WARN** (no video tags, animation found, reduced motion handled).
- **WhatsApp links:** 8 links to `https://wa.me/233542087876?s=p` on index: header, hero, gear CTA, full rig CTA, booking CTA, final band, footer, mobile floating button. The 404 page has 1.
- **Hidden reveals after scroll:** 0. No `.reveal` element was left at opacity below 1.
- **Copy sweep:** no em or en dashes, no banned phrases, no prices or currency (GH₵, GHS, ₵), no ratings or testimonials. Checked with grep over both HTML files.
- **Colours in CSS:** only the brief's palette (paper, white, ink, magenta and its text and pressed shades) plus neutral hairlines and the photo-loading backdrop. No gradients, no backdrop-filter, no text-shadow.
- **External requests:** Google Fonts only.

## QA environment note (not a site defect)
This VM's egress proxy breaks Chromium's TLS to fonts.googleapis.com (`ERR_TUNNEL_CONNECTION_FAILED`, a known sandbox issue). For QA, `tools/qa.mjs` answers those two hosts with the same Google Fonts CSS and woff2 files, fetched once with curl into `tools/fontcache/`. That way the shots show the real Anton and Inter. The site itself still loads from Google Fonts. Without the route, the only console error was that blocked font request.

## What was fixed between rounds (from viewing the shots)
1. Desktop hero headline was too tall and pushed the CTA to the fold. I reduced the clamp maximum from 9rem to 6.75rem.
2. The lead text sat over the brighter dance floor. I raised the flat photo tint from .28 to .38. It is a flat colour, not a gradient.
3. The "×" in "8×" fell back to a tiny glyph because Anton has no ×. Quantities now read "8 units", "2 units" and "1 unit".
4. The Full Rig flyer panel was stretched to the height of the list and left a big empty white box. It now aligns to the top and sticks beside the list on desktop.
5. Footer phone links were 43px tall. They now have a minimum height of 44px.
6. On mobile the Full Rig CTA label wrapped to two lines. It is now "Check your date".
7. The "Prefer to call?" numbers wrapped awkwardly on mobile. That line is now a flex row that wraps cleanly.
